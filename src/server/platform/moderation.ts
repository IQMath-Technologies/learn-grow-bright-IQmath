import { and, asc, desc, eq, inArray, isNotNull, isNull, like, ne, or, sql } from "drizzle-orm";

import type { AdminSessionUser } from "@/lib/admin-types";
import { inTransaction, type Database } from "@/server/db";
import {
  competitionLog,
  competitions,
  contactMessages,
  emailMessages,
  entries,
  entryMembers,
  organisations,
  userAccounts,
  userProfiles,
  users,
  userSessions,
} from "@/server/platform-schema";
import { adminActivityLog } from "@/server/schema";
import { logCompetition } from "@/server/platform/audit";
import { competitionStatus } from "@/server/platform/competition-rules";
import { participantEmails, toCompetitionView, type CompetitionRow } from "@/server/platform/competition-store";
import { lockCompetition } from "@/server/platform/competitions";
import { listingApproved, listingRejected, listingRestored, listingTakenDown, organisationDecided } from "@/server/platform/emails";
import { notFound, PlatformError } from "@/server/platform/errors";
import { queueEmail } from "@/server/platform/mailer";
import { toOrganisationView } from "@/server/platform/organisations";
import type { Transaction } from "@/server/db";

// Everything a platform admin does here is written to `admin_activity_log` in the same
// transaction, so no decision can exist without a record of who made it.

async function logAdmin(
  tx: Transaction,
  admin: AdminSessionUser,
  action: string,
  entityType: string,
  entityId: string,
  detail: string,
) {
  await tx.insert(adminActivityLog).values({
    id: crypto.randomUUID(),
    actorId: admin.id,
    actorEmail: admin.email,
    action,
    entityType,
    entityId,
    detail,
    createdAt: new Date().toISOString(),
  });
}

export async function reviewQueue(db: Database) {
  const rows = await db
    .select({ competition: competitions, organisation: organisations, ownerName: users.name, ownerEmail: users.email })
    .from(competitions)
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .innerJoin(users, eq(organisations.ownerUserId, users.id))
    .where(eq(competitions.status, "in_review"))
    .orderBy(asc(competitions.submittedAt));
  const waiting = await db
    .select({ organisation: organisations, ownerName: users.name, ownerEmail: users.email })
    .from(organisations)
    .innerJoin(users, eq(organisations.ownerUserId, users.id))
    .where(eq(organisations.status, "pending"))
    .orderBy(asc(organisations.createdAt));
  return {
    organisations: waiting.map((row) => ({
      ...toOrganisationView(row.organisation),
      ownerName: row.ownerName,
      ownerEmail: row.ownerEmail,
    })),
    competitions: rows.map((row) => ({
      id: row.competition.id,
      title: row.competition.title,
      organisationName: row.organisation.name,
      organisationStatus: toOrganisationView(row.organisation).status,
      ownerName: row.ownerName,
      ownerEmail: row.ownerEmail,
      submittedAt: row.competition.submittedAt?.toISOString() ?? null,
    })),
  };
}

export async function getCompetitionForReview(db: Database, competitionId: string) {
  const [row] = await db
    .select({ competition: competitions, organisation: organisations })
    .from(competitions)
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .where(and(eq(competitions.id, competitionId), ne(competitions.status, "draft")))
    .limit(1);
  if (!row) throw notFound("That competition");
  return {
    competition: await toCompetitionView(db, row.competition, row.organisation),
    organisation: toOrganisationView(row.organisation),
  };
}

export async function decideOrganisation(
  db: Database,
  admin: AdminSessionUser,
  input: { organisationId: string; verified: boolean; reason: string },
) {
  if (!input.verified && !input.reason) throw new PlatformError("invalid", "Give a reason.", { reason: "Give a reason." });
  await inTransaction(db, async (tx) => {
    const [row] = await tx.select().from(organisations).where(eq(organisations.id, input.organisationId)).for("update").limit(1);
    if (!row) throw notFound("That organisation");
    const [owner] = await tx.select({ email: users.email }).from(users).where(eq(users.id, row.ownerUserId)).limit(1);
    const now = new Date();
    await tx
      .update(organisations)
      .set({
        status: input.verified ? "verified" : "rejected",
        statusReason: input.verified ? null : input.reason,
        reviewedAt: now,
        updatedAt: now,
      })
      .where(eq(organisations.id, row.id));
    if (owner) await queueEmail(tx, owner.email, organisationDecided(row.name, row.id, input.verified ? null : input.reason));
    await logAdmin(
      tx,
      admin,
      input.verified ? "organisation_verified" : "organisation_rejected",
      "organisation",
      row.id,
      input.verified ? row.name : `${row.name}. Reason: ${input.reason}`,
    );
  });
}

async function lockedCompetition(tx: Transaction, competitionId: string) {
  await lockCompetition(tx, competitionId);
  const [row] = await tx
    .select({ competition: competitions, organisation: organisations, ownerEmail: users.email })
    .from(competitions)
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .innerJoin(users, eq(organisations.ownerUserId, users.id))
    .where(eq(competitions.id, competitionId))
    .limit(1);
  if (!row) throw notFound("That competition");
  return row;
}

async function setStatus(tx: Transaction, competition: CompetitionRow, values: Partial<CompetitionRow>) {
  await tx.update(competitions).set({ ...values, updatedAt: new Date() }).where(eq(competitions.id, competition.id));
}

export async function decideCompetition(
  db: Database,
  admin: AdminSessionUser,
  input: { competitionId: string; approved: boolean; reason: string },
) {
  if (!input.approved && !input.reason) throw new PlatformError("invalid", "Give a reason.", { reason: "Give a reason." });
  await inTransaction(db, async (tx) => {
    const { competition, organisation, ownerEmail } = await lockedCompetition(tx, input.competitionId);
    if (competition.status !== "in_review") throw new PlatformError("conflict", "This listing is no longer waiting for review.");
    if (input.approved) {
      if (organisation.status !== "verified") {
        throw new PlatformError("conflict", `Verify ${organisation.name} before you approve its listings.`);
      }
      if (competition.registrationClosesAt && competition.registrationClosesAt <= new Date()) {
        throw new PlatformError("conflict", "Its registration date has already passed. Reject it so the organiser can fix the dates.");
      }
      await setStatus(tx, competition, { status: "published", statusReason: null, publishedAt: competition.publishedAt ?? new Date() });
      await queueEmail(tx, ownerEmail, listingApproved(competition.title, competition.slug));
    } else {
      await setStatus(tx, competition, { status: "draft", statusReason: input.reason });
      await queueEmail(tx, ownerEmail, listingRejected(competition.title, competition.id, input.reason));
    }
    const action = input.approved ? "competition_approved" : "competition_rejected";
    await logAdmin(tx, admin, action, "competition", competition.id, input.approved ? competition.title : `${competition.title}. Reason: ${input.reason}`);
    await logCompetition(tx, competition.id, { type: "admin", id: admin.id }, action, input.reason);
  });
}

export async function setTakedown(
  db: Database,
  admin: AdminSessionUser,
  input: { competitionId: string; removed: boolean; reason: string },
) {
  if (!input.reason) throw new PlatformError("invalid", "Give a reason.", { reason: "Give a reason." });
  await inTransaction(db, async (tx) => {
    const { competition, ownerEmail } = await lockedCompetition(tx, input.competitionId);
    const participants = await participantEmails(tx, competition.id);
    if (input.removed ? competition.status !== "published" && competition.status !== "cancelled" : competition.status !== "removed") {
      throw new PlatformError("conflict", input.removed ? "Only a public listing can be taken down." : "This listing is not taken down.");
    }
    if (input.removed) {
      await setStatus(tx, competition, { status: "removed", statusReason: input.reason });
      await queueEmail(tx, ownerEmail, listingTakenDown(competition.title, `/organise/competitions/${competition.id}`, input.reason));
      await queueEmail(tx, participants, listingTakenDown(competition.title, "/dashboard", input.reason));
    } else {
      // A cancelled competition must not come back as a running one.
      const [cancelled] = await tx
        .select({ reason: competitionLog.detail })
        .from(competitionLog)
        .where(and(eq(competitionLog.competitionId, competition.id), eq(competitionLog.action, "cancelled")))
        .limit(1);
      await setStatus(tx, competition, cancelled ? { status: "cancelled", statusReason: cancelled.reason } : { status: "published", statusReason: null });
      await queueEmail(tx, [ownerEmail, ...participants], listingRestored(competition.title, competition.slug));
    }
    const action = input.removed ? "competition_taken_down" : "competition_restored";
    await logAdmin(tx, admin, action, "competition", competition.id, `${competition.title}. Reason: ${input.reason}`);
    await logCompetition(tx, competition.id, { type: "admin", id: admin.id }, action, input.reason);
  });
}

export async function listAllCompetitions(db: Database) {
  const rows = await db
    .select({
      competition: competitions,
      organisationName: organisations.name,
      entryCount: sql<number>`(select count(*) from ${entries} where ${entries.competitionId} = ${competitions.id} and ${entries.status} = 'active')`.mapWith(Number),
    })
    .from(competitions)
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .where(ne(competitions.status, "draft"))
    .orderBy(desc(competitions.updatedAt))
    .limit(500);
  return rows.map((row) => ({
    id: row.competition.id,
    slug: row.competition.slug,
    title: row.competition.title,
    organisationName: row.organisationName,
    status: competitionStatus(row.competition.status),
    statusReason: row.competition.statusReason,
    entryCount: row.entryCount,
  }));
}

export async function searchUsers(db: Database, query: string) {
  const pattern = `%${query.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
  const rows = await db
    .select()
    .from(users)
    .where(and(isNull(users.deletedAt), query ? or(like(users.email, pattern), like(users.name, pattern)) : undefined))
    // People who asked to be deleted come first.
    .orderBy(desc(isNotNull(users.deletionRequestedAt)), desc(users.createdAt))
    .limit(100);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.emailVerified,
    createdAt: row.createdAt.toISOString(),
    blockedReason: row.blockedAt ? (row.blockedReason ?? "Blocked") : null,
    deletionRequestedAt: row.deletionRequestedAt?.toISOString() ?? null,
  }));
}

export async function setUserBlock(db: Database, admin: AdminSessionUser, input: { userId: string; blocked: boolean; reason: string }) {
  if (!input.reason) throw new PlatformError("invalid", "Give a reason.", { reason: "Give a reason." });
  await inTransaction(db, async (tx) => {
    const [row] = await tx.select().from(users).where(eq(users.id, input.userId)).for("update").limit(1);
    if (!row || row.deletedAt) throw notFound("That account");
    await tx
      .update(users)
      .set({ blockedAt: input.blocked ? new Date() : null, blockedReason: input.blocked ? input.reason : null, updatedAt: new Date() })
      .where(eq(users.id, row.id));
    if (input.blocked) await tx.delete(userSessions).where(eq(userSessions.userId, row.id));
    await logAdmin(tx, admin, input.blocked ? "user_blocked" : "user_unblocked", "user", row.id, `Reason: ${input.reason}`);
  });
}

/**
 * Carries out a person's deletion request. Past entries stay so that results still add up, but
 * nothing in them identifies the person any more.
 */
export async function deleteUserData(db: Database, admin: AdminSessionUser, userId: string) {
  await inTransaction(db, async (tx) => {
    const [row] = await tx.select().from(users).where(eq(users.id, userId)).for("update").limit(1);
    if (!row || row.deletedAt) throw notFound("That account");
    if (!row.deletionRequestedAt) throw new PlatformError("conflict", "This person has not asked for their account to be deleted.");
    const running = await tx
      .select({ title: competitions.title })
      .from(competitions)
      .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
      .where(
        and(
          eq(organisations.ownerUserId, row.id),
          inArray(competitions.status, ["in_review", "published"]),
          or(isNull(competitions.endsAt), sql`${competitions.endsAt} > ${new Date()}`),
        ),
      )
      .limit(1);
    if (running[0]) {
      throw new PlatformError("conflict", `They still run ${running[0].title}. It must end or be cancelled first.`);
    }
    const now = new Date();
    const email = `deleted-${row.id}@deleted.invalid`;
    await tx
      .update(entryMembers)
      .set({ sharedName: "Deleted user", sharedEmail: email, sharedInstitution: "", sharedCourse: null, sharedGraduationYear: null })
      .where(eq(entryMembers.userId, row.id));
    await tx.delete(userProfiles).where(eq(userProfiles.userId, row.id));
    await tx.delete(userSessions).where(eq(userSessions.userId, row.id));
    await tx.delete(userAccounts).where(eq(userAccounts.userId, row.id));
    await tx.delete(emailMessages).where(eq(emailMessages.recipient, row.email));
    await tx
      .update(users)
      .set({ name: "Deleted user", email, emailVerified: false, image: null, deletedAt: now, updatedAt: now })
      .where(eq(users.id, row.id));
    await logAdmin(tx, admin, "user_deleted", "user", row.id, "Deleted at the person's request.");
  });
}

export async function listFailedEmails(db: Database) {
  const rows = await db
    .select()
    .from(emailMessages)
    .where(or(eq(emailMessages.status, "failed"), and(eq(emailMessages.status, "queued"), isNotNull(emailMessages.lastError))))
    .orderBy(desc(emailMessages.createdAt))
    .limit(100);
  return rows.map((row) => ({
    id: row.id,
    recipient: row.recipient,
    subject: row.subject,
    status: row.status,
    attempts: row.attempts,
    lastError: row.lastError ?? "",
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function listContactMessages(db: Database) {
  const rows = await db.select().from(contactMessages).orderBy(isNotNull(contactMessages.handledAt), desc(contactMessages.createdAt)).limit(200);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    topic: row.topic,
    message: row.message,
    handled: row.handledAt !== null,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function setMessageHandled(db: Database, messageId: string, handled: boolean) {
  await db.update(contactMessages).set({ handledAt: handled ? new Date() : null }).where(eq(contactMessages.id, messageId));
}
