import { and, eq, ne } from "drizzle-orm";

import type { Database } from "@/server/db";
import { competitions, storedFiles } from "@/server/platform-schema";
import { requireOwnCompetition } from "@/server/platform/competition-store";
import { PlatformError } from "@/server/platform/errors";
import { storeFile } from "@/server/platform/storage";
import type { Viewer } from "@/server/platform/viewer";

/** Sets or, with no file, removes the banner. */
export async function setBanner(db: Database, viewer: Viewer, competitionId: string, file: File | null) {
  const { competition } = await requireOwnCompetition(db, viewer, competitionId);
  if (competition.status !== "draft" && competition.status !== "published") {
    throw new PlatformError("conflict", "The banner cannot be changed right now.");
  }
  const stored = file ? await storeFile(db, viewer, "banner", file) : null;
  await db
    .update(competitions)
    .set({ bannerFileId: stored?.id ?? null, updatedAt: new Date() })
    .where(eq(competitions.id, competition.id));
  return { bannerUrl: stored ? `/api/banners/${stored.id}` : null };
}

/** A banner in use on a listing. Its id cannot be guessed, so the listing pages decide who learns it. */
export async function findBanner(db: Database, fileId: string) {
  const [row] = await db
    .select({ file: storedFiles })
    .from(storedFiles)
    .innerJoin(competitions, eq(competitions.bannerFileId, storedFiles.id))
    .where(and(eq(storedFiles.id, fileId), eq(storedFiles.purpose, "banner"), ne(competitions.status, "removed")))
    .limit(1);
  return row?.file ?? null;
}
