import { and, desc, eq, inArray, sql } from "drizzle-orm";

import {
  competitionDraftSchema,
  type CompetitionCard,
  type CompetitionDraft,
  type CompetitionKind,
  type CompetitionMode,
  type PublicCompetitionView,
  type RoundInput,
} from "@/lib/platform/types";
import { inTransaction, type Database, type Transaction } from "@/server/db";
import {
  competitionRounds,
  competitions,
  entries,
  organisations,
  resultVersions,
  roundOutcomes,
  submissions,
} from "@/server/platform-schema";
import { logCompetition } from "@/server/platform/audit";
import {
  changesToAnnounce,
  competitionPhase,
  competitionStatus,
  draftProblems,
  emptyDraft,
  normaliseDraft,
  reviewProblems,
  settledProblems,
} from "@/server/platform/competition-rules";
import {
  bannerUrl,
  loadRounds,
  participantEmails,
  requireOwnCompetition,
  toCompetitionView,
  toDraft,
  toRoundView,
  type CompetitionRow,
} from "@/server/platform/competition-store";
import { competitionCancelled, competitionChanged, listingWaiting } from "@/server/platform/emails";
import { invalidFields, notFound, PlatformError } from "@/server/platform/errors";
import { queueEmail } from "@/server/platform/mailer";
import { requireOwnOrganisation } from "@/server/platform/organisations";
import { findStanding } from "@/server/platform/standing";
import { reviewerEmails } from "@/server/platform/staff";
import type { Viewer } from "@/server/platform/viewer";

const moment = (value: string | null) => (value === null ? null : new Date(value));

function draftColumns(draft: CompetitionDraft) {
  return {
    title: draft.title,
    kind: draft.kind,
    summary: draft.summary,
    description: draft.description,
    rules: draft.rules,
    mode: draft.mode,
    venue: draft.venue,
    registrationOpensAt: moment(draft.registrationOpensAt),
    registrationClosesAt: moment(draft.registrationClosesAt),
    startsAt: moment(draft.startsAt),
    endsAt: moment(draft.endsAt),
    eligibleOccupation: draft.eligibleOccupation,
    minGraduationYear: draft.minGraduationYear,
    maxGraduationYear: draft.maxGraduationYear,
    eligibilityNote: draft.eligibilityNote,
    minTeamSize: draft.minTeamSize,
    maxTeamSize: draft.maxTeamSize,
    prizes: JSON.stringify(draft.prizes),
    contactName: draft.contactName,
    contactEmail: draft.contactEmail,
    contactPhone: draft.contactPhone,
  };
}

function slugFor(title: string, id: string) {
  const words = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  // Part of the id keeps two events with the same title apart.
  return `${words || "competition"}-${id.slice(0, 6)}`;
}

export async function createCompetition(
  db: Database,
  viewer: Viewer,
  input: { organisationId: string; title: string; kind: CompetitionKind },
) {
  const organisation = await requireOwnOrganisation(db, viewer, input.organisationId);
  const draft = competitionDraftSchema.parse({ ...emptyDraft, title: input.title, kind: input.kind });
  const id = crypto.randomUUID();
  const now = new Date();
  await inTransaction(db, async (tx) => {
    await tx.insert(competitions).values({
      id,
      organisationId: organisation.id,
      slug: slugFor(draft.title, id),
      ...draftColumns(draft),
      bannerFileId: null,
      status: "draft",
      statusReason: null,
      submittedAt: null,
      publishedAt: null,
      createdAt: now,
      updatedAt: now,
    });
    await logCompetition(tx, id, { type: "user", id: viewer.id }, "created");
  });
  return { id };
}

export async function listMyCompetitions(db: Database, viewer: Viewer) {
  const rows = await db
    .select({
      competition: competitions,
      organisationName: organisations.name,
      entryCount: sql<number>`(select count(*) from ${entries} where ${entries.competitionId} = ${competitions.id} and ${entries.status} = 'active')`.mapWith(Number),
    })
    .from(competitions)
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .where(eq(organisations.ownerUserId, viewer.id))
    .orderBy(desc(competitions.updatedAt));
  const now = new Date();
  return rows.map(({ competition, organisationName, entryCount }) => ({
    id: competition.id,
    slug: competition.slug,
    title: competition.title,
    organisationName,
    status: competitionStatus(competition.status),
    statusReason: competition.statusReason,
    phase: competitionPhase(competition, now),
    registrationClosesAt: competition.registrationClosesAt?.toISOString() ?? null,
    entryCount,
  }));
}

export async function getMyCompetition(db: Database, viewer: Viewer, competitionId: string) {
  const { competition, organisation } = await requireOwnCompetition(db, viewer, competitionId);
  return toCompetitionView(db, competition, organisation);
}

async function saveRounds(tx: Transaction, competitionId: string, rounds: readonly RoundInput[]) {
  const existing = await loadRounds(tx, competitionId);
  const known = new Set(existing.map((round) => round.id));
  const kept = rounds.flatMap((round) => (round.id ? [round.id] : []));
  if (kept.some((id) => !known.has(id)) || new Set(kept).size !== kept.length) throw notFound("That round");

  const dropped = existing.filter((round) => !kept.includes(round.id)).map((round) => round.id);
  if (dropped.length > 0) {
    const used = await tx.select({ id: submissions.id }).from(submissions).where(inArray(submissions.roundId, dropped)).limit(1);
    const published = await tx
      .select({ id: resultVersions.id })
      .from(resultVersions)
      .where(inArray(resultVersions.roundId, dropped))
      .limit(1);
    if (used.length > 0 || published.length > 0) {
      throw new PlatformError("conflict", "A round that already has submissions or results cannot be removed.");
    }
    await tx.delete(roundOutcomes).where(inArray(roundOutcomes.roundId, dropped));
    await tx.delete(competitionRounds).where(inArray(competitionRounds.id, dropped));
  }

  const now = new Date();
  for (const [position, round] of rounds.entries()) {
    const columns = {
      position,
      title: round.title,
      kind: round.kind,
      instructions: round.instructions,
      externalUrl: round.kind === "external" ? round.externalUrl : "",
      startsAt: moment(round.startsAt),
      endsAt: moment(round.endsAt),
      updatedAt: now,
    };
    if (round.id) {
      await tx.update(competitionRounds).set(columns).where(eq(competitionRounds.id, round.id));
    } else {
      await tx.insert(competitionRounds).values({ id: crypto.randomUUID(), competitionId, createdAt: now, ...columns });
    }
  }
}

/** Order and type of rounds are fixed once anyone has submitted or been given a result. */
async function assertRoundsMayChange(tx: Transaction, competitionId: string, rounds: readonly RoundInput[]) {
  const existing = await loadRounds(tx, competitionId);
  const ids = existing.map((round) => round.id);
  if (ids.length === 0) return;
  const [used] = await tx.select({ id: submissions.id }).from(submissions).where(inArray(submissions.roundId, ids)).limit(1);
  const [published] = await tx.select({ id: resultVersions.id }).from(resultVersions).where(inArray(resultVersions.roundId, ids)).limit(1);
  if (!used && !published) return;
  const sameStart = existing.every((round, index) => rounds[index]?.id === round.id && rounds[index]?.kind === round.kind);
  if (!sameStart) {
    throw new PlatformError("conflict", "Submissions or results exist, so rounds can only be added at the end or have their dates changed.");
  }
}

function assertLiveChangeAllowed(before: CompetitionDraft, after: CompetitionDraft, hasEntries: boolean) {
  if (!hasEntries) return;
  if (after.minTeamSize > before.minTeamSize) {
    throw invalidFields({ minTeamSize: "People have registered, so the smallest team size cannot go up." });
  }
  if (after.maxTeamSize < before.maxTeamSize) {
    throw invalidFields({ maxTeamSize: "People have registered, so the largest team size cannot go down." });
  }
}

export async function saveCompetition(
  db: Database,
  viewer: Viewer,
  competitionId: string,
  input: { draft: CompetitionDraft; rounds: RoundInput[] },
) {
  const draft = normaliseDraft(input.draft);
  const rounds = input.rounds.map((round) => ({
    ...round,
    startsAt: moment(round.startsAt)?.toISOString() ?? null,
    endsAt: moment(round.endsAt)?.toISOString() ?? null,
  }));
  return inTransaction(db, async (tx) => {
    await lockCompetition(tx, competitionId);
    const { competition } = await requireOwnCompetition(tx, viewer, competitionId);
    if (competition.status === "in_review") {
      throw new PlatformError("conflict", "This listing is being reviewed. Withdraw it from review to change it.");
    }
    if (competition.status !== "draft" && competition.status !== "published") {
      throw new PlatformError("conflict", "This competition can no longer be changed.");
    }

    const live = competition.status === "published";
    const before = { draft: toDraft(competition), rounds: (await loadRounds(tx, competition.id)).map(toRoundView) };
    // First, because it explains the problem better than the date checks below.
    const decided = await tx
      .select({ roundId: resultVersions.roundId })
      .from(resultVersions)
      .innerJoin(competitionRounds, eq(resultVersions.roundId, competitionRounds.id))
      .where(eq(competitionRounds.competitionId, competition.id));
    const settled = settledProblems(before.rounds, { draft, rounds }, new Set(decided.map((row) => row.roundId)), new Date());
    if (Object.keys(settled).length > 0) throw invalidFields(settled);

    // A live page must stay complete, so it gets the full check without the "date has passed" rule.
    const problems = live ? reviewProblems(draft, rounds, new Date(0)) : draftProblems(draft, rounds);
    if (Object.keys(problems).length > 0) throw invalidFields(problems);

    const recipients = live ? await participantEmails(tx, competition.id) : [];
    if (live) assertLiveChangeAllowed(before.draft, draft, recipients.length > 0);
    await assertRoundsMayChange(tx, competition.id, rounds);

    await tx
      .update(competitions)
      .set({
        ...draftColumns(draft),
        ...(live ? {} : { slug: slugFor(draft.title, competition.id) }),
        updatedAt: new Date(),
      })
      .where(eq(competitions.id, competition.id));
    await saveRounds(tx, competition.id, rounds);

    if (!live) return { notified: 0 };
    const changes = changesToAnnounce(before, { draft, rounds });
    await logCompetition(tx, competition.id, { type: "user", id: viewer.id }, "edited_live", changes.join(", ") || "wording");
    if (changes.length === 0) return { notified: 0 };
    await queueEmail(tx, recipients, competitionChanged(draft.title, competition.slug, changes));
    return { notified: new Set(recipients).size };
  });
}

/** Makes changes to one competition wait for each other. */
export async function lockCompetition(tx: Transaction, competitionId: string) {
  await tx.select({ id: competitions.id }).from(competitions).where(eq(competitions.id, competitionId)).for("update");
}

export async function sendForReview(db: Database, viewer: Viewer, competitionId: string) {
  await inTransaction(db, async (tx) => {
    await lockCompetition(tx, competitionId);
    const { competition, organisation } = await requireOwnCompetition(tx, viewer, competitionId);
    if (competition.status !== "draft") throw new PlatformError("conflict", "Only a draft can be sent for review.");
    const rounds = (await loadRounds(tx, competition.id)).map(toRoundView);
    const problems = reviewProblems(toDraft(competition), rounds, new Date());
    if (Object.keys(problems).length > 0) {
      throw invalidFields(problems, "Some details are still missing.");
    }
    const now = new Date();
    await tx
      .update(competitions)
      .set({ status: "in_review", statusReason: null, submittedAt: now, updatedAt: now })
      .where(eq(competitions.id, competition.id));
    await logCompetition(tx, competition.id, { type: "user", id: viewer.id }, "sent_for_review");
    await queueEmail(tx, await reviewerEmails(tx), listingWaiting(competition.title, organisation.name, competition.id));
  });
}

export async function withdrawFromReview(db: Database, viewer: Viewer, competitionId: string) {
  await inTransaction(db, async (tx) => {
    await lockCompetition(tx, competitionId);
    const { competition } = await requireOwnCompetition(tx, viewer, competitionId);
    if (competition.status !== "in_review") throw new PlatformError("conflict", "This listing is not in review.");
    await tx.update(competitions).set({ status: "draft", updatedAt: new Date() }).where(eq(competitions.id, competition.id));
    await logCompetition(tx, competition.id, { type: "user", id: viewer.id }, "withdrawn_from_review");
  });
}

export async function cancelCompetition(db: Database, viewer: Viewer, competitionId: string, reason: string) {
  await inTransaction(db, async (tx) => {
    await lockCompetition(tx, competitionId);
    const { competition } = await requireOwnCompetition(tx, viewer, competitionId);
    if (competition.status !== "published") {
      throw new PlatformError("conflict", "Only a published competition can be cancelled.");
    }
    await tx
      .update(competitions)
      .set({ status: "cancelled", statusReason: reason, updatedAt: new Date() })
      .where(eq(competitions.id, competition.id));
    await logCompetition(tx, competition.id, { type: "user", id: viewer.id }, "cancelled", reason);
    await queueEmail(
      tx,
      await participantEmails(tx, competition.id),
      competitionCancelled(competition.title, competition.slug, reason),
    );
  });
}

/** Deletes a draft that never went public. */
export async function deleteDraft(db: Database, viewer: Viewer, competitionId: string) {
  await inTransaction(db, async (tx) => {
    await lockCompetition(tx, competitionId);
    const { competition } = await requireOwnCompetition(tx, viewer, competitionId);
    if (competition.status !== "draft" || competition.publishedAt) {
      throw new PlatformError("conflict", "Only a draft that was never published can be deleted.");
    }
    await tx.delete(competitionRounds).where(eq(competitionRounds.competitionId, competition.id));
    await tx.delete(competitions).where(eq(competitions.id, competition.id));
  });
}

const publicStatuses = ["published", "cancelled"];

export async function findPublicCompetition(db: Database, slug: string) {
  const [row] = await db
    .select({ competition: competitions, organisation: organisations })
    .from(competitions)
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .where(and(eq(competitions.slug, slug), inArray(competitions.status, publicStatuses)))
    .limit(1);
  if (!row) throw notFound("That competition");
  return row;
}

export async function getPublicCompetition(db: Database, slug: string): Promise<PublicCompetitionView> {
  const { competition, organisation } = await findPublicCompetition(db, slug);
  const view = await toCompetitionView(db, competition, organisation);
  return { ...view, ...(await findStanding(db, view)) };
}

function toCard(row: CompetitionRow, organisationName: string, now: Date): CompetitionCard {
  const draft = toDraft(row);
  return {
    slug: row.slug,
    title: row.title,
    kind: draft.kind,
    summary: row.summary,
    mode: draft.mode,
    organisationName,
    bannerUrl: bannerUrl(row),
    registrationClosesAt: draft.registrationClosesAt,
    startsAt: draft.startsAt,
    minTeamSize: row.minTeamSize,
    maxTeamSize: row.maxTeamSize,
    phase: competitionPhase(row, now),
  };
}

export async function listPublicCompetitions(
  db: Database,
  filter: {
    query: string;
    show: "open" | "closed" | "all";
    kind?: CompetitionKind | undefined;
    mode?: CompetitionMode | undefined;
    page: number;
    pageSize: number;
  },
) {
  const now = new Date();
  const isClosed = sql`(${competitions.status} = 'cancelled' or ${competitions.registrationClosesAt} <= ${now})`;
  const pattern = `%${filter.query.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
  const where = and(
    inArray(competitions.status, publicStatuses),
    filter.show === "all" ? undefined : filter.show === "closed" ? isClosed : sql`not ${isClosed}`,
    filter.kind ? eq(competitions.kind, filter.kind) : undefined,
    filter.mode ? eq(competitions.mode, filter.mode) : undefined,
    filter.query
      ? sql`(lower(${competitions.title}) like lower(${pattern}) or lower(${competitions.summary}) like lower(${pattern}) or lower(${organisations.name}) like lower(${pattern}))`
      : undefined,
  );
  const [total] = await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(competitions)
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .where(where);
  const rows = await db
    .select({ competition: competitions, organisationName: organisations.name })
    .from(competitions)
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .where(where)
    // Open ones first with the nearest deadline on top, then closed ones with the latest on top.
    .orderBy(
      sql`${isClosed}`,
      sql`if(${isClosed}, null, ${competitions.registrationClosesAt})`,
      desc(competitions.registrationClosesAt),
      competitions.id,
    )
    .limit(filter.pageSize)
    .offset((filter.page - 1) * filter.pageSize);
  return {
    total: total?.count ?? 0,
    items: rows.map((row) => toCard(row.competition, row.organisationName, now)),
  };
}

