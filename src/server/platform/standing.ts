import { and, asc, eq, inArray, sql } from "drizzle-orm";

import type { CompetitionView, PublicWinner } from "@/lib/platform/types";
import type { Db } from "@/server/db";
import { entries, entryMembers } from "@/server/platform-schema";
import { latestResults } from "@/server/platform/results";

/** What everyone may see about the entries: how many people registered, and who won once that is published. */
export async function findStanding(db: Db, competition: Pick<CompetitionView, "id" | "status" | "rounds">) {
  const [people] = await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(entryMembers)
    .where(eq(entryMembers.competitionId, competition.id));
  return { registeredCount: people?.count ?? 0, winners: await findWinners(db, competition) };
}

async function findWinners(db: Db, competition: Pick<CompetitionView, "status" | "rounds">): Promise<PublicWinner[]> {
  const final = competition.rounds.at(-1);
  if (!final || competition.status !== "published") return [];
  const outcomes = (await latestResults(db, [final.id])).get(final.id)?.outcomes ?? {};
  const placed = Object.keys(outcomes).filter((id) => outcomes[id] === "winner" || outcomes[id] === "runner_up");
  if (placed.length === 0) return [];
  const rows = await db
    .select({ id: entries.id, teamName: entries.teamName, leader: entryMembers.sharedName })
    .from(entries)
    .innerJoin(entryMembers, and(eq(entryMembers.entryId, entries.id), eq(entryMembers.role, "leader")))
    .where(inArray(entries.id, placed))
    .orderBy(asc(entries.createdAt), asc(entries.id));
  const named = (place: PublicWinner["outcome"]) =>
    rows.filter((row) => outcomes[row.id] === place).map((row) => ({ id: row.id, name: row.teamName ?? row.leader, outcome: place }));
  return [...named("winner"), ...named("runner_up")];
}
