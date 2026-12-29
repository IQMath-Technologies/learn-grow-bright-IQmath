import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { outcomes, type Outcome, type RoundDeskView, type SubmissionView } from "@/lib/platform/types";
import { inTransaction, type Database, type Db } from "@/server/db";
import {
  entries,
  entryMembers,
  resultVersions,
  roundOutcomes,
  storedFiles,
  submissions,
  users,
} from "@/server/platform-schema";
import { logCompetition } from "@/server/platform/audit";
import { loadRounds, requireOwnCompetition, toRoundView, type CompetitionRow, type RoundRow } from "@/server/platform/competition-store";
import { resultsPublished } from "@/server/platform/emails";
import { notFound, PlatformError } from "@/server/platform/errors";
import { queueEmail } from "@/server/platform/mailer";
import { fileUrl } from "@/server/platform/storage";
import type { Viewer } from "@/server/platform/viewer";

const outcomeMap = z.record(z.string(), z.enum(outcomes));
const linkList = z.array(z.string());

export type PublishedResults = {
  version: number;
  outcomes: Record<string, Outcome>;
  correctionReason: string | null;
  publishedAt: Date;
};

export function outcomesFor(isFinalRound: boolean): Outcome[] {
  return isFinalRound ? ["winner", "runner_up", "out"] : ["through", "out"];
}

/** The newest published results of each round. Working outcomes are never included. */
export async function latestResults(db: Db, roundIds: string[]) {
  const latest = new Map<string, PublishedResults>();
  if (roundIds.length === 0) return latest;
  const rows = await db
    .select()
    .from(resultVersions)
    .where(inArray(resultVersions.roundId, roundIds))
    .orderBy(asc(resultVersions.version));
  for (const row of rows) {
    const parsed: unknown = JSON.parse(row.outcomes);
    latest.set(row.roundId, {
      version: row.version,
      outcomes: outcomeMap.parse(parsed),
      correctionReason: row.correctionReason,
      publishedAt: row.publishedAt,
    });
  }
  return latest;
}

/**
 * Whether an entry is still in the competition when `round` starts. A round without published
 * results lets everyone on, so a late organiser never locks teams out of the next deadline.
 */
export function isStillIn(entryId: string, round: RoundRow, rounds: RoundRow[], results: Map<string, PublishedResults>) {
  return rounds
    .filter((earlier) => earlier.position < round.position)
    .every((earlier) => {
      const published = results.get(earlier.id);
      return !published || published.outcomes[entryId] === "through";
    });
}

export function toSubmissionView(row: {
  submission: typeof submissions.$inferSelect;
  file: typeof storedFiles.$inferSelect | null;
  submittedBy: string;
}): SubmissionView {
  const links: unknown = JSON.parse(row.submission.links);
  return {
    body: row.submission.body,
    links: linkList.parse(links),
    file: row.file ? { name: row.file.fileName, url: fileUrl(row.file.id), sizeBytes: row.file.sizeBytes } : null,
    submittedBy: row.submittedBy,
    version: row.submission.version,
    receivedAt: row.submission.receivedAt.toISOString(),
  };
}

export async function loadSubmissions(db: Db, where: { roundId: string } | { entryId: string }) {
  return db
    .select({ submission: submissions, file: storedFiles, submittedBy: users.name })
    .from(submissions)
    .innerJoin(users, eq(submissions.submittedByUserId, users.id))
    .leftJoin(storedFiles, eq(submissions.fileId, storedFiles.id))
    .where("roundId" in where ? eq(submissions.roundId, where.roundId) : eq(submissions.entryId, where.entryId));
}

/** Confirmed entries, meaning enough members, with the member names. */
async function confirmedEntries(db: Db, competition: CompetitionRow) {
  const rows = await db
    .select({ entry: entries, name: entryMembers.sharedName, email: users.email, userId: entryMembers.userId })
    .from(entries)
    .innerJoin(entryMembers, eq(entryMembers.entryId, entries.id))
    .innerJoin(users, eq(entryMembers.userId, users.id))
    .where(and(eq(entries.competitionId, competition.id), eq(entries.status, "active")))
    .orderBy(asc(entries.createdAt), asc(entries.id), asc(entryMembers.role), asc(entryMembers.joinedAt));
  const grouped = new Map<string, { id: string; teamName: string | null; members: { name: string; email: string }[] }>();
  for (const row of rows) {
    const entry = grouped.get(row.entry.id) ?? { id: row.entry.id, teamName: row.entry.teamName, members: [] };
    entry.members.push({ name: row.name, email: row.email });
    grouped.set(row.entry.id, entry);
  }
  return [...grouped.values()].filter((entry) => entry.members.length >= competition.minTeamSize);
}

async function loadRoundDesk(db: Db, viewer: Viewer, competitionId: string, roundId: string) {
  const { competition } = await requireOwnCompetition(db, viewer, competitionId);
  const rounds = await loadRounds(db, competition.id);
  const round = rounds.find((entry) => entry.id === roundId);
  if (!round) throw notFound("That round");
  const results = await latestResults(db, rounds.map((entry) => entry.id));
  const taking = (await confirmedEntries(db, competition)).filter((entry) => isStillIn(entry.id, round, rounds, results));
  const isFinalRound = round.position === rounds.at(-1)?.position;
  // A round added after this one changes which outcomes fit, and an old choice must not be published.
  const permitted = outcomesFor(isFinalRound);
  const working = await db.select().from(roundOutcomes).where(eq(roundOutcomes.roundId, round.id));
  return {
    competition,
    rounds,
    round,
    results,
    taking,
    working: new Map(working.map((row) => [row.entryId, permitted.find((entry) => entry === row.outcome) ?? null])),
    isFinalRound,
  };
}

type RoundDesk = Awaited<ReturnType<typeof loadRoundDesk>>;

function publishProblem({ competition, rounds, round, results, taking, working }: RoundDesk) {
  const now = new Date();
  if (competition.status !== "published") return "Results can only be published for a live competition.";
  if (!competition.registrationClosesAt || competition.registrationClosesAt > now) return "Wait until registration closes.";
  if (!round.endsAt || round.endsAt > now) return "Wait until this round ends.";
  const previous = rounds.filter((entry) => entry.position < round.position).at(-1);
  if (previous && !results.has(previous.id)) return `Publish the results of ${previous.title} first.`;
  const later = rounds.find((entry) => entry.position > round.position && results.has(entry.id));
  if (later) return `The results of ${later.title} are already published, so these can no longer change. Correct them there instead.`;
  if (taking.length === 0) return "No confirmed entries are in this round.";
  const missing = taking.filter((entry) => !working.get(entry.id)).length;
  if (missing > 0) return missing === 1 ? "1 entry still needs an outcome." : `${missing} entries still need an outcome.`;
  return null;
}

export async function getRoundDesk(db: Database, viewer: Viewer, competitionId: string, roundId: string): Promise<RoundDeskView> {
  const desk = await loadRoundDesk(db, viewer, competitionId, roundId);
  const published = desk.results.get(desk.round.id);
  const received = new Map((await loadSubmissions(db, { roundId })).map((row) => [row.submission.entryId, row]));
  return {
    round: toRoundView(desk.round),
    isFinalRound: desk.isFinalRound,
    publishProblem: publishProblem(desk),
    publishedVersion: published?.version ?? 0,
    publishedAt: published?.publishedAt.toISOString() ?? null,
    entries: desk.taking.map((entry) => {
      const submission = received.get(entry.id);
      return {
        entryId: entry.id,
        name: entry.teamName ?? entry.members[0]?.name ?? "Entry",
        members: entry.members.map((member) => member.name),
        submission: submission ? toSubmissionView(submission) : null,
        outcome: desk.working.get(entry.id) ?? null,
        publishedOutcome: published?.outcomes[entry.id] ?? null,
      };
    }),
  };
}

export async function setOutcomes(
  db: Database,
  viewer: Viewer,
  input: { competitionId: string; roundId: string; entryIds: string[]; outcome: Outcome },
) {
  await inTransaction(db, async (tx) => {
    const desk = await loadRoundDesk(tx, viewer, input.competitionId, input.roundId);
    if (!outcomesFor(desk.isFinalRound).includes(input.outcome)) throw new PlatformError("invalid", "That outcome does not fit this round.");
    const taking = new Set(desk.taking.map((entry) => entry.id));
    if (input.entryIds.some((id) => !taking.has(id))) throw notFound("That entry");
    if (input.entryIds.length === 0) return;
    const updatedAt = new Date();
    for (const entryId of input.entryIds) {
      await tx
        .insert(roundOutcomes)
        .values({ id: crypto.randomUUID(), roundId: input.roundId, entryId, outcome: input.outcome, updatedAt })
        .onDuplicateKeyUpdate({ set: { outcome: input.outcome, updatedAt } });
    }
  });
}

export async function publishResults(
  db: Database,
  viewer: Viewer,
  input: { competitionId: string; roundId: string; reason: string },
) {
  return inTransaction(db, async (tx) => {
    const desk = await loadRoundDesk(tx, viewer, input.competitionId, input.roundId);
    const problem = publishProblem(desk);
    if (problem) throw new PlatformError("conflict", problem);
    const previous = desk.results.get(desk.round.id);
    if (previous && !input.reason) {
      throw new PlatformError("invalid", "Say why the results changed.", { reason: "Say why the results changed." });
    }
    const final: Record<string, Outcome> = {};
    for (const entry of desk.taking) {
      const outcome = desk.working.get(entry.id);
      if (outcome) final[entry.id] = outcome;
    }
    const version = (previous?.version ?? 0) + 1;
    // The unique (round, version) key refuses a second publish that started from the same version.
    await tx.insert(resultVersions).values({
      id: crypto.randomUUID(),
      roundId: desk.round.id,
      version,
      outcomes: JSON.stringify(final),
      correctionReason: previous ? input.reason : null,
      publishedByUserId: viewer.id,
      publishedAt: new Date(),
    });
    await logCompetition(
      tx,
      desk.competition.id,
      { type: "user", id: viewer.id },
      previous ? "results_corrected" : "results_published",
      `${desk.round.title}, version ${version}${previous ? `. Reason: ${input.reason}` : ""}`,
    );
    const recipients = desk.taking.flatMap((entry) => entry.members.map((member) => member.email));
    await queueEmail(tx, recipients, resultsPublished(desk.competition.title, desk.round.title, Boolean(previous)));
    return { version, notified: new Set(recipients).size };
  });
}

export async function resultHistory(db: Database, viewer: Viewer, competitionId: string, roundId: string) {
  const { competition } = await requireOwnCompetition(db, viewer, competitionId);
  const rounds = await loadRounds(db, competition.id);
  if (!rounds.some((round) => round.id === roundId)) throw notFound("That round");
  const rows = await db
    .select({ version: resultVersions.version, reason: resultVersions.correctionReason, publishedAt: resultVersions.publishedAt })
    .from(resultVersions)
    .where(eq(resultVersions.roundId, roundId))
    .orderBy(desc(resultVersions.version));
  return rows.map((row) => ({ ...row, publishedAt: row.publishedAt.toISOString() }));
}
