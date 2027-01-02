import { and, asc, eq, inArray, lt, lte, or, sql } from "drizzle-orm";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { siteConfig } from "@/lib/site-config";
import { getDb, type Database, type Db } from "@/server/db";
import { brevoConfigured, sendBrevoEmail } from "@/server/email";
import { isLocalDev } from "@/server/env";
import { emailMessages } from "@/server/platform-schema";

// Emails are saved in the same transaction as the change they announce, then sent in the
// background. A slow or failing email service therefore never loses a registration, and a failed
// message stays on record until it is retried.

const MAX_ATTEMPTS = 5;
const STUCK_AFTER_MS = 5 * 60_000;

export interface EmailContent {
  template: string;
  subject: string;
  /** Plain sentences. They are escaped before they reach the email. */
  lines: string[];
  button?: { label: string; url: string };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderEmail(content: EmailContent) {
  const paragraphs = content.lines.map((line) => `<p style="margin:0 0 16px">${escapeHtml(line)}</p>`).join("");
  const button = content.button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(content.button.url)}" style="background:#1176BF;color:#ffffff;padding:12px 20px;border-radius:999px;text-decoration:none;display:inline-block">${escapeHtml(content.button.label)}</a></p><p style="margin:0 0 16px;font-size:13px;color:#475569">If the button does not work, open this address:<br>${escapeHtml(content.button.url)}</p>`
    : "";
  return `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1E293B;max-width:560px;margin:0 auto;padding:24px">${paragraphs}${button}<p style="margin:24px 0 0;font-size:13px;color:#475569">${escapeHtml(siteConfig.legalName)}</p></div>`;
}

export async function queueEmail(db: Db, recipients: string | string[], content: EmailContent) {
  const now = new Date();
  // Deleted accounts keep a made-up address so that results still add up. Nobody reads it.
  const list = [...new Set(typeof recipients === "string" ? [recipients] : recipients)].filter((address) => !address.endsWith("@deleted.invalid"));
  if (list.length === 0) return;
  const html = renderEmail(content);
  await db.insert(emailMessages).values(
    list.map((recipient) => ({
      id: crypto.randomUUID(),
      recipient,
      template: content.template,
      subject: content.subject.slice(0, 255),
      html,
      status: "queued",
      attempts: 0,
      lastError: null,
      sendAfter: now,
      createdAt: now,
      sentAt: null,
    })),
  );
}

type EmailRow = typeof emailMessages.$inferSelect;

/** Without an email service on a developer's machine, messages land in `.local/outbox` and the terminal shows their link. */
async function saveToOutbox(message: EmailRow) {
  const folder = resolve(process.cwd(), ".local/outbox");
  await mkdir(folder, { recursive: true });
  const stamp = message.createdAt.toISOString().replaceAll(":", "-");
  await writeFile(
    resolve(folder, `${stamp}-${message.template}-${message.id.slice(0, 8)}.html`),
    `<!-- To: ${escapeHtml(message.recipient)} | Subject: ${escapeHtml(message.subject)} -->\n${message.html}\n`,
  );
  const link = message.html.match(/href="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&");
  console.log(`\nEmail to ${message.recipient}: ${message.subject}${link ? `\n  ${link}` : ""}\n`);
}

async function deliver(message: EmailRow) {
  if (brevoConfigured()) {
    await sendBrevoEmail({ to: message.recipient, subject: message.subject, html: message.html });
  } else if (isLocalDev()) {
    await saveToOutbox(message);
  } else {
    throw new Error("Email is not set up: add BREVO_API_KEY and BREVO_SENDER_EMAIL.");
  }
}

/** Takes one message for this process, or returns false when another one already has it. */
async function claim(db: Database, message: EmailRow) {
  const now = new Date();
  const [result] = await db
    .update(emailMessages)
    .set({ status: "sending", attempts: message.attempts + 1, sendAfter: new Date(now.getTime() + STUCK_AFTER_MS) })
    .where(
      and(
        eq(emailMessages.id, message.id),
        eq(emailMessages.status, message.status),
        eq(emailMessages.attempts, message.attempts),
      ),
    );
  return result.affectedRows === 1;
}

export async function sendDueEmails(db: Database) {
  for (;;) {
    const due = await db
      .select()
      .from(emailMessages)
      .where(
        and(
          // "sending" past its time means the server stopped halfway through.
          inArray(emailMessages.status, ["queued", "sending"]),
          lte(emailMessages.sendAfter, new Date()),
          lt(emailMessages.attempts, MAX_ATTEMPTS),
        ),
      )
      .orderBy(
        sql`case when ${emailMessages.template} in ('verify_email', 'reset_password') then 0 else 1 end`,
        asc(emailMessages.createdAt),
      )
      .limit(1);
    if (due.length === 0) return;
    for (const message of due) {
      if (!(await claim(db, message))) continue;
      const attempts = message.attempts + 1;
      try {
        await deliver(message);
        // The body can hold a login or invitation link, so it is not kept after sending.
        await db
          .update(emailMessages)
          .set({ status: "sent", sentAt: new Date(), html: "", lastError: null })
          .where(eq(emailMessages.id, message.id));
      } catch (error) {
        const reason = error instanceof Error ? error.message : "Unknown error";
        console.error(`Email ${message.template} (${message.id}) failed: ${reason}`);
        await db
          .update(emailMessages)
          .set({
            status: attempts >= MAX_ATTEMPTS ? "failed" : "queued",
            lastError: reason.slice(0, 500),
            // 1, 4, 9, then 16 minutes.
            sendAfter: new Date(Date.now() + attempts ** 2 * 60_000),
          })
          .where(eq(emailMessages.id, message.id));
      }
    }
  }
}

/** Puts failed messages back in the queue. Returns how many. */
export async function retryFailedEmails(db: Database) {
  const [result] = await db
    .update(emailMessages)
    .set({ status: "queued", attempts: 0, sendAfter: new Date() })
    .where(or(eq(emailMessages.status, "failed"), and(eq(emailMessages.status, "sending"), lt(emailMessages.sendAfter, new Date()))));
  return result.affectedRows;
}

let running = false;
let requested = false;
let timer: ReturnType<typeof setInterval> | null = null;

/** Starts sending in the background. Call it after the change is saved. */
export function wakeMailer() {
  timer ??= setInterval(wakeMailer, 60_000);
  timer.unref();
  requested = true;
  if (running) return;
  running = true;
  void (async () => {
    try {
      while (requested) {
        requested = false;
        await sendDueEmails(await getDb());
      }
    } catch (error) {
      console.error("Sending email failed:", error);
    } finally {
      running = false;
    }
  })();
}
