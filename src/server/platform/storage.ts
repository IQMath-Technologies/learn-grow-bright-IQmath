import { AwsClient } from "aws4fetch";
import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { eq } from "drizzle-orm";

import type { Database } from "@/server/db";
import { getEnv, isLocalDev } from "@/server/env";
import { storedFiles } from "@/server/platform-schema";
import { countAttempt } from "@/server/platform/limits";
import { invalidFields, PlatformError } from "@/server/platform/errors";
import type { Viewer } from "@/server/platform/viewer";

export type FilePurpose = "banner" | "submission";
type FileRow = typeof storedFiles.$inferSelect;

const MB = 1024 * 1024;
const LINK_MINUTES = 15;

interface FileType {
  contentType: string;
  /** The first bytes a real file of this type has, so a renamed file is refused. */
  signature: number[];
}

const PDF: FileType = { contentType: "application/pdf", signature: [0x25, 0x50, 0x44, 0x46] };
const PNG: FileType = { contentType: "image/png", signature: [0x89, 0x50, 0x4e, 0x47] };
const JPEG: FileType = { contentType: "image/jpeg", signature: [0xff, 0xd8, 0xff] };
const ZIP: FileType = { contentType: "application/zip", signature: [0x50, 0x4b, 0x03, 0x04] };

const allowed: Record<FilePurpose, { maxBytes: number; types: Record<string, FileType>; hint: string }> = {
  banner: { maxBytes: 3 * MB, types: { png: PNG, jpg: JPEG, jpeg: JPEG }, hint: "Use a PNG or JPG up to 3 MB." },
  submission: {
    maxBytes: 10 * MB,
    types: {
      pdf: PDF,
      zip: ZIP,
      png: PNG,
      jpg: JPEG,
      jpeg: JPEG,
      pptx: { ...ZIP, contentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" },
      docx: { ...ZIP, contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
    },
    hint: "Use a PDF, PowerPoint, Word, ZIP, PNG or JPG file up to 10 MB.",
  },
};

export function maxUploadBytes(purpose: FilePurpose) {
  return allowed[purpose].maxBytes;
}

/** Works with Cloudflare R2 and anything else that speaks the S3 protocol. */
function bucket() {
  const endpoint = getEnv("STORAGE_ENDPOINT");
  const name = getEnv("STORAGE_BUCKET");
  const accessKeyId = getEnv("STORAGE_ACCESS_KEY_ID");
  const secretAccessKey = getEnv("STORAGE_SECRET_ACCESS_KEY");
  if (!endpoint || !name || !accessKeyId || !secretAccessKey) return null;
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: getEnv("STORAGE_REGION") ?? "auto" });
  return { client, url: (key: string) => `${endpoint.replace(/\/+$/, "")}/${name}/${key}` };
}

function localPath(key: string) {
  return resolve(process.cwd(), ".local/files", key);
}

async function writeObject(key: string, bytes: Uint8Array<ArrayBuffer>, contentType: string) {
  const remote = bucket();
  if (remote) {
    const response = await remote.client.fetch(remote.url(key), {
      method: "PUT",
      body: bytes,
      headers: { "content-type": contentType },
      signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) throw new Error(`File storage answered ${response.status} when saving.`);
    return;
  }
  if (!isLocalDev()) {
    // A hosted server's own disk is wiped on every release, so files saved there would vanish.
    throw new PlatformError("unavailable", "File uploads are not set up yet. Share a link instead.");
  }
  await mkdir(dirname(localPath(key)), { recursive: true });
  await writeFile(localPath(key), bytes);
}

export async function readObject(key: string): Promise<BodyInit | null> {
  const remote = bucket();
  if (remote) {
    const response = await remote.client.fetch(remote.url(key), { signal: AbortSignal.timeout(60_000) });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`File storage answered ${response.status} when reading.`);
    return response.body;
  }
  try {
    return new Uint8Array(await readFile(localPath(key)));
  } catch {
    return null;
  }
}

function safeName(name: string) {
  const cleaned = name.replace(/[\p{Cc}/\\"<>|:*?]/gu, "").trim();
  return cleaned.slice(-200) || "file";
}

export async function storeFile(db: Database, viewer: Viewer, purpose: FilePurpose, file: File) {
  await countAttempt(db, `upload:${viewer.id}`, { max: 60, windowMinutes: 60 });
  const rules = allowed[purpose];
  const extension = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  const type = Object.hasOwn(rules.types, extension) ? rules.types[extension] : undefined;
  if (!type || file.size === 0 || file.size > rules.maxBytes) throw invalidFields({ file: rules.hint }, rules.hint);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (type.signature.some((byte, index) => bytes[index] !== byte)) {
    throw invalidFields({ file: `This file is not a real .${extension} file.` }, `This file is not a real .${extension} file.`);
  }
  const id = crypto.randomUUID();
  const storageKey = `${purpose}/${id}`;
  await writeObject(storageKey, bytes, type.contentType);
  await db.insert(storedFiles).values({
    id,
    ownerUserId: viewer.id,
    purpose,
    storageKey,
    fileName: safeName(file.name),
    contentType: type.contentType,
    sizeBytes: file.size,
    createdAt: new Date(),
  });
  return { id };
}

export async function findFile(db: Database, id: string) {
  const [row] = await db.select().from(storedFiles).where(eq(storedFiles.id, id)).limit(1);
  return row ?? null;
}

function linkSecret() {
  const secret = getEnv("BETTER_AUTH_SECRET");
  if (secret) return secret;
  if (isLocalDev()) return "local-development-file-links";
  throw new Error("Set BETTER_AUTH_SECRET to a long random value.");
}

function signature(id: string, expires: number) {
  return createHmac("sha256", linkSecret()).update(`file:${id}:${expires}`).digest("hex");
}

/** A private link that stops working after 15 minutes. Check access before handing one out. */
export function fileUrl(id: string) {
  const expires = Date.now() + LINK_MINUTES * 60_000;
  return `/api/files/${id}?expires=${expires}&signature=${signature(id, expires)}`;
}

export function fileLinkIsValid(id: string, expires: string | null, given: string | null) {
  const until = Number(expires);
  if (!given || !Number.isSafeInteger(until) || until < Date.now()) return false;
  const expected = Buffer.from(signature(id, until));
  const actual = Buffer.from(given);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function fileHeaders(row: FileRow) {
  return {
    "content-type": row.contentType,
    // Always downloaded, never opened as a page on this site.
    "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(row.fileName)}`,
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  };
}
