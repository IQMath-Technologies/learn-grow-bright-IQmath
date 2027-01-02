import { and, asc, eq, inArray, sql } from "drizzle-orm";

import {
  competitionKinds,
  competitionModes,
  eligibleOccupations,
  prizeSchema,
  type CompetitionDraft,
  type CompetitionView,
  type RoundView,
} from "@/lib/platform/types";
import type { Db } from "@/server/db";
import {
  competitionRounds,
  competitions,
  entryMembers,
  organisations,
  users,
} from "@/server/platform-schema";
import { competitionPhase, competitionStatus } from "@/server/platform/competition-rules";
import { notFound } from "@/server/platform/errors";
import type { Viewer } from "@/server/platform/viewer";

export type CompetitionRow = typeof competitions.$inferSelect;
export type RoundRow = typeof competitionRounds.$inferSelect;

const iso = (value: Date | null) => value?.toISOString() ?? null;

export function parsePrizes(value: string) {
  const parsed: unknown = JSON.parse(value);
  return prizeSchema.array().parse(parsed);
}

export function bannerUrl(row: Pick<CompetitionRow, "bannerFileId">) {
  return row.bannerFileId ? `/api/banners/${row.bannerFileId}` : null;
}

export function toDraft(row: CompetitionRow): CompetitionDraft {
  return {
    title: row.title,
    kind: competitionKinds.find((kind) => kind === row.kind) ?? "other",
    summary: row.summary,
    description: row.description,
    rules: row.rules,
    mode: competitionModes.find((mode) => mode === row.mode) ?? "online",
    venue: row.venue,
    registrationOpensAt: iso(row.registrationOpensAt),
    registrationClosesAt: iso(row.registrationClosesAt),
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
    eligibleOccupation: eligibleOccupations.find((entry) => entry === row.eligibleOccupation) ?? "anyone",
    minGraduationYear: row.minGraduationYear,
    maxGraduationYear: row.maxGraduationYear,
    eligibilityNote: row.eligibilityNote,
    minTeamSize: row.minTeamSize,
    maxTeamSize: row.maxTeamSize,
    prizes: parsePrizes(row.prizes),
    contactName: row.contactName,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
  };
}

export function toRoundView(row: RoundRow): RoundView {
  return {
    id: row.id,
    position: row.position,
    title: row.title,
    kind: row.kind === "external" ? "external" : "submission",
    instructions: row.instructions,
    externalUrl: row.externalUrl,
    startsAt: iso(row.startsAt),
    endsAt: iso(row.endsAt),
  };
}

export async function loadRounds(db: Db, competitionId: string) {
  return db
    .select()
    .from(competitionRounds)
    .where(eq(competitionRounds.competitionId, competitionId))
    .orderBy(asc(competitionRounds.position));
}

export async function toCompetitionView(
  db: Db,
  row: CompetitionRow,
  organisation: { name: string; website: string | null },
): Promise<CompetitionView> {
  const rounds = await loadRounds(db, row.id);
  return {
    ...toDraft(row),
    id: row.id,
    slug: row.slug,
    bannerUrl: bannerUrl(row),
    organisationId: row.organisationId,
    organisationName: organisation.name,
    organisationWebsite: organisation.website ?? "",
    status: competitionStatus(row.status),
    statusReason: row.statusReason,
    phase: competitionPhase(row, new Date()),
    rounds: rounds.map(toRoundView),
  };
}

/** Loads a competition only for the person who owns its organisation. */
export async function requireOwnCompetition(db: Db, viewer: Viewer, competitionId: string) {
  const [row] = await db
    .select({ competition: competitions, organisation: organisations })
    .from(competitions)
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .where(and(eq(competitions.id, competitionId), eq(organisations.ownerUserId, viewer.id)))
    .limit(1);
  if (!row) throw notFound("That competition");
  return row;
}

/** Everyone currently entered, for announcements. */
export async function participantEmails(db: Db, competitionId: string) {
  const rows = await db
    .select({ email: users.email })
    .from(entryMembers)
    .innerJoin(users, eq(entryMembers.userId, users.id))
    .where(eq(entryMembers.competitionId, competitionId));
  return rows.map((row) => row.email);
}

/** Number of members in each entry. */
export async function memberCounts(db: Db, entryIds: string[]) {
  if (entryIds.length === 0) return new Map<string, number>();
  const rows = await db
    .select({ entryId: entryMembers.entryId, count: sql<number>`count(*)`.mapWith(Number) })
    .from(entryMembers)
    .where(inArray(entryMembers.entryId, entryIds))
    .groupBy(entryMembers.entryId);
  return new Map(rows.map((row) => [row.entryId, row.count]));
}

