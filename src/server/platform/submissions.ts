import { and, eq } from "drizzle-orm";

import { inTransaction, type Database } from "@/server/db";
import { entries, entryMembers, submissions } from "@/server/platform-schema";
import { loadRounds } from "@/server/platform/competition-store";
import { submissionReceived } from "@/server/platform/emails";
import { membersNeeded, requireMyEntry } from "@/server/platform/entries";
import { invalidFields, notFound, PlatformError } from "@/server/platform/errors";
import { countAttempt } from "@/server/platform/limits";
import { queueEmail } from "@/server/platform/mailer";
import { isStillIn, latestResults } from "@/server/platform/results";
import { storeFile } from "@/server/platform/storage";
import type { Viewer } from "@/server/platform/viewer";

export interface SubmissionInput {
  entryId: string;
  roundId: string;
  body: string;
  links: string[];
  /** A new file, or null to leave things as `keepFile` says. */
  file: File | null;
  keepFile: boolean;
}

async function assertMaySubmit(db: Parameters<typeof requireMyEntry>[0], viewer: Viewer, input: SubmissionInput, at: Date) {
  const { competition, entry } = await requireMyEntry(db, viewer, input.entryId);
  const rounds = await loadRounds(db, competition.id);
  const round = rounds.find((item) => item.id === input.roundId);
  if (!round) throw notFound("That round");
  if (round.kind !== "submission") throw new PlatformError("invalid", "This round is held somewhere else.");
  if (competition.status !== "published") throw new PlatformError("conflict", "This competition is not running.");
  if (!round.startsAt || round.startsAt > at) throw new PlatformError("conflict", "This round has not started yet.");
  if (!round.endsAt || round.endsAt <= at) throw new PlatformError("conflict", "The deadline has passed. Submissions are closed.");
  const members = await db.select({ email: entryMembers.sharedEmail }).from(entryMembers).where(eq(entryMembers.entryId, entry.id));
  if (membersNeeded(competition, members.length) > 0) {
    throw new PlatformError("conflict", "Your team needs more members before it can submit.");
  }
  const results = await latestResults(db, rounds.map((item) => item.id));
  if (!isStillIn(entry.id, round, rounds, results)) {
    throw new PlatformError("forbidden", "Your entry did not go through to this round.");
  }
  return { competition, round, emails: members.map((member) => member.email) };
}

export async function submitWork(db: Database, viewer: Viewer, input: SubmissionInput) {
  // One time for the whole request, so the deadline check and the receipt always agree.
  const receivedAt = new Date();
  await countAttempt(db, `submit:${viewer.id}`, { max: 60, windowMinutes: 60 });
  await assertMaySubmit(db, viewer, input, receivedAt);
  const uploaded = input.file ? await storeFile(db, viewer, "submission", input.file) : null;

  return inTransaction(db, async (tx) => {
    // Two teammates submitting together take turns, and the later one becomes the new version.
    await tx.select({ id: entries.id }).from(entries).where(eq(entries.id, input.entryId)).for("update");
    const { competition, round, emails } = await assertMaySubmit(tx, viewer, input, receivedAt);
    const [previous] = await tx
      .select()
      .from(submissions)
      .where(and(eq(submissions.roundId, round.id), eq(submissions.entryId, input.entryId)))
      .limit(1);
    const fileId = uploaded?.id ?? (input.keepFile ? (previous?.fileId ?? null) : null);
    if (!input.body && input.links.length === 0 && !fileId) {
      throw invalidFields({ body: "Add some text, a link or a file." }, "Add some text, a link or a file.");
    }
    const columns = {
      body: input.body,
      links: JSON.stringify(input.links),
      fileId,
      submittedByUserId: viewer.id,
      version: (previous?.version ?? 0) + 1,
      receivedAt,
    };
    if (previous) {
      await tx.update(submissions).set(columns).where(eq(submissions.id, previous.id));
    } else {
      await tx.insert(submissions).values({ id: crypto.randomUUID(), roundId: round.id, entryId: input.entryId, ...columns });
    }
    await queueEmail(tx, emails, submissionReceived(competition.title, round.title, input.entryId, receivedAt));
    return { receivedAt: receivedAt.toISOString(), version: columns.version };
  });
}

