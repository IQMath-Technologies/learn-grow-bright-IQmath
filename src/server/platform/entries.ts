import { and, asc, eq } from "drizzle-orm";

import type { ProfileInput, RegistrationInput } from "@/lib/platform/types";
import { inTransaction, type Database, type Db, type Transaction } from "@/server/db";
import { competitions, entries, entryMembers, teamInvites } from "@/server/platform-schema";
import { logCompetition } from "@/server/platform/audit";
import { requireOwnCompetition, type CompetitionRow } from "@/server/platform/competition-store";
import { findPublicCompetition } from "@/server/platform/competitions";
import { registrationReceived, removedFromEntry, teamConfirmed, teamIncomplete, teamInvitation } from "@/server/platform/emails";
import { assertRegistrationOpen, eligibilityProblem, registrationProblem } from "@/server/platform/entry-rules";
import { invalidFields, isDuplicateKey, notFound, PlatformError } from "@/server/platform/errors";
import { countAttempt } from "@/server/platform/limits";
import { queueEmail } from "@/server/platform/mailer";
import { saveProfile } from "@/server/platform/profiles";
import type { Viewer } from "@/server/platform/viewer";
import { getAppUrl } from "@/server/env";
import { randomToken } from "@/server/crypto";
import { organisations } from "@/server/platform-schema";

type MemberRow = typeof entryMembers.$inferSelect;

const ALREADY_ENTERED = "You are already in an entry for this competition. Leave it first to join another.";

export function membersNeeded(competition: Pick<CompetitionRow, "minTeamSize">, memberCount: number) {
  return Math.max(0, competition.minTeamSize - memberCount);
}

/** Makes changes to one team wait for each other, so it can never pass its largest size. */
async function lockEntry(tx: Transaction, entryId: string) {
  await tx.select({ id: entries.id }).from(entries).where(eq(entries.id, entryId)).for("update");
}

async function loadMembers(db: Db, entryId: string) {
  return db
    .select()
    .from(entryMembers)
    .where(eq(entryMembers.entryId, entryId))
    .orderBy(asc(entryMembers.joinedAt), asc(entryMembers.id));
}

/** Loads an entry only for someone who is in it. */
export async function requireMyEntry(db: Db, viewer: Viewer, entryId: string) {
  const [row] = await db
    .select({ entry: entries, competition: competitions, member: entryMembers })
    .from(entryMembers)
    .innerJoin(entries, eq(entryMembers.entryId, entries.id))
    .innerJoin(competitions, eq(entries.competitionId, competitions.id))
    .where(and(eq(entryMembers.entryId, entryId), eq(entryMembers.userId, viewer.id), eq(entries.status, "active")))
    .limit(1);
  if (!row) throw notFound("That entry");
  return row;
}

function requireLeader(member: MemberRow) {
  if (member.role !== "leader") throw new PlatformError("forbidden", "Only the team leader can do that.");
}

async function assertMayEnter(db: Database, viewer: Viewer, competition: CompetitionRow, profile: ProfileInput) {
  if (!viewer.emailVerified) {
    throw new PlatformError("forbidden", "Confirm your email address before you register. Check your inbox for the link.");
  }
  assertRegistrationOpen(competition);
  const [own] = await db
    .select({ id: organisations.id })
    .from(organisations)
    .where(and(eq(organisations.id, competition.organisationId), eq(organisations.ownerUserId, viewer.id)))
    .limit(1);
  if (own) throw new PlatformError("forbidden", "You cannot enter a competition you organise.");
  const problem = eligibilityProblem(competition, profile, new Date());
  if (problem) throw new PlatformError("forbidden", problem);
}

async function addMember(
  tx: Transaction,
  viewer: Viewer,
  entry: { id: string; competitionId: string },
  role: "leader" | "member",
  profile: ProfileInput,
) {
  const now = new Date();
  try {
    await tx.insert(entryMembers).values({
      id: crypto.randomUUID(),
      entryId: entry.id,
      competitionId: entry.competitionId,
      userId: viewer.id,
      role,
      sharedName: profile.name,
      sharedEmail: viewer.email,
      sharedOccupation: profile.occupation,
      sharedInstitution: profile.institution,
      sharedCourse: profile.course || null,
      sharedGraduationYear: profile.graduationYear,
      consentedAt: now,
      joinedAt: now,
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw new PlatformError("conflict", ALREADY_ENTERED);
    throw error;
  }
}

export async function register(db: Database, viewer: Viewer, input: RegistrationInput) {
  await countAttempt(db, `register:${viewer.id}`, { max: 30, windowMinutes: 60 });
  const { competition } = await findPublicCompetition(db, input.slug);
  await assertMayEnter(db, viewer, competition, input.profile);
  const isTeamEvent = competition.maxTeamSize > 1;
  const teamName = isTeamEvent ? input.teamName : "";
  if (competition.minTeamSize > 1 && !teamName) throw invalidFields({ teamName: "Give your team a name." });

  const entryId = crypto.randomUUID();
  await inTransaction(db, async (tx) => {
    const now = new Date();
    await saveProfile(tx, viewer, input.profile);
    await tx.insert(entries).values({
      id: entryId,
      competitionId: competition.id,
      teamName: teamName || null,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    await addMember(tx, viewer, { id: entryId, competitionId: competition.id }, "leader", input.profile);
    if (isTeamEvent) {
      await tx.insert(teamInvites).values(newInvite(entryId, viewer, null));
    }
    await queueEmail(tx, viewer.email, registrationReceived(competition.title, entryId, membersNeeded(competition, 1)));
  });
  return { entryId };
}

function newInvite(entryId: string, viewer: Viewer, email: string | null) {
  return {
    id: crypto.randomUUID(),
    entryId,
    token: randomToken(24),
    email,
    status: "pending",
    createdByUserId: viewer.id,
    createdAt: new Date(),
    respondedAt: null,
  };
}

export function inviteUrl(token: string) {
  return `${getAppUrl()}/invite/${token}`;
}

export async function inviteByEmail(db: Database, viewer: Viewer, entryId: string, email: string) {
  await countAttempt(db, `invite:${viewer.id}`, { max: 30, windowMinutes: 60 });
  await inTransaction(db, async (tx) => {
    await lockEntry(tx, entryId);
    const { entry, competition, member } = await requireMyEntry(tx, viewer, entryId);
    requireLeader(member);
    assertRegistrationOpen(competition);
    const members = await loadMembers(tx, entryId);
    if (members.length >= competition.maxTeamSize) throw new PlatformError("conflict", "Your team is already full.");
    if (members.some((entryMember) => entryMember.sharedEmail === email)) {
      throw invalidFields({ email: "This person is already in your team." });
    }
    const pending = await tx
      .select()
      .from(teamInvites)
      .where(and(eq(teamInvites.entryId, entryId), eq(teamInvites.email, email), eq(teamInvites.status, "pending")))
      .limit(1);
    const invite = pending[0] ?? newInvite(entryId, viewer, email);
    if (!pending[0]) await tx.insert(teamInvites).values(invite);
    await queueEmail(
      tx,
      email,
      teamInvitation({
        title: competition.title,
        teamName: entry.teamName ?? `${viewer.name}'s team`,
        leader: viewer.name,
        url: inviteUrl(invite.token),
      }),
    );
  });
}

/** Cancels one emailed invitation, or swaps the shared link for a new one. */
export async function revokeInvite(db: Database, viewer: Viewer, entryId: string, inviteId: string) {
  await inTransaction(db, async (tx) => {
    await lockEntry(tx, entryId);
    const { competition, member } = await requireMyEntry(tx, viewer, entryId);
    requireLeader(member);
    assertRegistrationOpen(competition);
    const [invite] = await tx
      .select()
      .from(teamInvites)
      .where(and(eq(teamInvites.id, inviteId), eq(teamInvites.entryId, entryId)))
      .limit(1);
    if (!invite) throw notFound("That invitation");
    await tx.update(teamInvites).set({ status: "revoked", respondedAt: new Date() }).where(eq(teamInvites.id, invite.id));
    if (invite.email === null) await tx.insert(teamInvites).values(newInvite(entryId, viewer, null));
  });
}

async function findInvite(db: Db, token: string) {
  const [row] = await db
    .select({ invite: teamInvites, entry: entries, competition: competitions, organisationName: organisations.name })
    .from(teamInvites)
    .innerJoin(entries, eq(teamInvites.entryId, entries.id))
    .innerJoin(competitions, eq(entries.competitionId, competitions.id))
    .innerJoin(organisations, eq(competitions.organisationId, organisations.id))
    .where(eq(teamInvites.token, token))
    .limit(1);
  if (!row) throw notFound("That invitation");
  return row;
}

function inviteProblem(row: Awaited<ReturnType<typeof findInvite>>, memberCount: number) {
  if (row.entry.status !== "active" || row.invite.status === "revoked") return "This invitation is no longer valid. Ask for a new link.";
  if (row.invite.status === "accepted") return "This invitation was already used.";
  if (row.invite.status === "declined") return "This invitation was declined.";
  if (memberCount >= row.competition.maxTeamSize) return "This team is already full.";
  return null;
}

export async function getInvite(db: Database, token: string) {
  const row = await findInvite(db, token);
  const members = await loadMembers(db, row.entry.id);
  let problem = inviteProblem(row, members.length);
  if (!problem) {
    try {
      assertRegistrationOpen(row.competition);
    } catch (error) {
      problem = error instanceof PlatformError ? error.message : "Registration has closed.";
    }
  }
  return {
    competitionTitle: row.competition.title,
    competitionSlug: row.competition.slug,
    organisationName: row.organisationName,
    teamName: row.entry.teamName,
    invitedBy: members.find((member) => member.role === "leader")?.sharedName ?? "A teammate",
    memberCount: members.length,
    maxTeamSize: row.competition.maxTeamSize,
    problem,
  };
}

export async function acceptInvite(db: Database, viewer: Viewer, token: string, profile: ProfileInput) {
  await countAttempt(db, `register:${viewer.id}`, { max: 30, windowMinutes: 60 });
  const found = await findInvite(db, token);
  await assertMayEnter(db, viewer, found.competition, profile);
  await inTransaction(db, async (tx) => {
    await lockEntry(tx, found.entry.id);
    // Read again now that nobody else can change this team.
    const current = await findInvite(tx, token);
    const members = await loadMembers(tx, current.entry.id);
    if (members.some((member) => member.userId === viewer.id)) {
      throw new PlatformError("conflict", "You are already in this team.");
    }
    const problem = inviteProblem(current, members.length);
    if (problem) throw new PlatformError("conflict", problem);
    assertRegistrationOpen(current.competition);

    await saveProfile(tx, viewer, profile);
    await addMember(tx, viewer, current.entry, "member", profile);
    if (current.invite.email !== null) {
      await tx.update(teamInvites).set({ status: "accepted", respondedAt: new Date() }).where(eq(teamInvites.id, current.invite.id));
    }
    const { competition, entry } = current;
    const count = members.length + 1;
    await queueEmail(tx, viewer.email, registrationReceived(competition.title, entry.id, membersNeeded(competition, count)));
    if (count === competition.minTeamSize) {
      await queueEmail(tx, members.map((member) => member.sharedEmail), teamConfirmed(competition.title, entry.id));
    }
  });
  return { entryId: found.entry.id };
}

/** Turns down an emailed invitation. Nothing changes for a shared link, which others may still use. */
export async function declineInvite(db: Database, token: string) {
  const { invite } = await findInvite(db, token);
  if (invite.email === null || invite.status !== "pending") return;
  await db
    .update(teamInvites)
    .set({ status: "declined", respondedAt: new Date() })
    .where(and(eq(teamInvites.id, invite.id), eq(teamInvites.status, "pending")));
}

async function removeFromEntry(tx: Transaction, competition: CompetitionRow, entryId: string, userId: string) {
  const members = await loadMembers(tx, entryId);
  const leaving = members.find((member) => member.userId === userId);
  if (!leaving) throw notFound("That team member");
  await tx.delete(entryMembers).where(eq(entryMembers.id, leaving.id));
  const now = new Date();
  // Members are in joining order, so the first one left is the longest-standing.
  const left = members.filter((member) => member.id !== leaving.id);
  const [next] = left;
  if (!next) {
    await tx.update(entries).set({ status: "withdrawn", updatedAt: now }).where(eq(entries.id, entryId));
  } else if (leaving.role === "leader") {
    await tx.update(entryMembers).set({ role: "leader" }).where(eq(entryMembers.id, next.id));
  }
  if (members.length === competition.minTeamSize && left.length > 0) {
    await queueEmail(
      tx,
      left.map((member) => member.sharedEmail),
      teamIncomplete({
        title: competition.title,
        entryId,
        membersNeeded: membersNeeded(competition, left.length),
        canStillInvite: registrationProblem(competition, now) === null,
      }),
    );
  }
  return leaving;
}

export async function leaveEntry(db: Database, viewer: Viewer, entryId: string) {
  await inTransaction(db, async (tx) => {
    await lockEntry(tx, entryId);
    const { competition } = await requireMyEntry(tx, viewer, entryId);
    assertTeamMayChange(competition);
    await removeFromEntry(tx, competition, entryId, viewer.id);
  });
}

function assertTeamMayChange(competition: CompetitionRow) {
  try {
    assertRegistrationOpen(competition);
  } catch {
    throw new PlatformError("conflict", "Registration has closed, so teams are locked. Ask the organiser for help.");
  }
}

export async function removeTeammate(db: Database, viewer: Viewer, entryId: string, userId: string) {
  await inTransaction(db, async (tx) => {
    await lockEntry(tx, entryId);
    const { competition, member } = await requireMyEntry(tx, viewer, entryId);
    requireLeader(member);
    if (userId === viewer.id) throw new PlatformError("invalid", "Use Leave team to remove yourself.");
    assertTeamMayChange(competition);
    const removed = await removeFromEntry(tx, competition, entryId, userId);
    await queueEmail(tx, removed.sharedEmail, removedFromEntry({ title: competition.title, slug: competition.slug, by: "leader", reason: null }));
  });
}

/** The organiser can still take someone out after teams lock. The reason is kept. */
export async function organiserRemoveMember(
  db: Database,
  viewer: Viewer,
  input: { competitionId: string; entryId: string; userId: string; reason: string },
) {
  await inTransaction(db, async (tx) => {
    const { competition } = await requireOwnCompetition(tx, viewer, input.competitionId);
    const [entry] = await tx
      .select()
      .from(entries)
      .where(and(eq(entries.id, input.entryId), eq(entries.competitionId, competition.id), eq(entries.status, "active")))
      .for("update")
      .limit(1);
    if (!entry) throw notFound("That entry");
    const removed = await removeFromEntry(tx, competition, entry.id, input.userId);
    await queueEmail(
      tx,
      removed.sharedEmail,
      removedFromEntry({ title: competition.title, slug: competition.slug, by: "organiser", reason: input.reason }),
    );
    await logCompetition(
      tx,
      competition.id,
      { type: "user", id: viewer.id },
      "member_removed",
      `Removed user ${removed.userId} from entry ${entry.id}. Reason: ${input.reason}`,
    );
  });
}
