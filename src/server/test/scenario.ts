import type { AdminSessionUser } from "@/lib/admin-types";
import type { CompetitionDraft, RoundInput } from "@/lib/platform/types";
import type { Database } from "@/server/db";
import { emptyDraft } from "@/server/platform/competition-rules";
import { createCompetition, getMyCompetition, saveCompetition, sendForReview } from "@/server/platform/competitions";
import { acceptInvite, register } from "@/server/platform/entries";
import { getMyEntry } from "@/server/platform/dashboard";
import { decideCompetition, decideOrganisation } from "@/server/platform/moderation";
import { createOrganisation } from "@/server/platform/organisations";
import type { Viewer } from "@/server/platform/viewer";
import { studentProfile } from "@/server/test/database";

export const admin: AdminSessionUser = {
  id: "00000000-0000-0000-0000-00000000aaaa",
  email: "admin@example.test",
  name: "Test Admin",
  role: "super_admin",
};

/** Registration 1 to 5 March, round 1 on 6 March, round 2 on 8 March, all 2027. */
export const times = {
  beforeOpen: "2027-02-20T00:00:00.000Z",
  open: "2027-03-02T00:00:00.000Z",
  closed: "2027-03-05T12:00:00.000Z",
  round1: "2027-03-06T12:00:00.000Z",
  afterRound1: "2027-03-07T12:00:00.000Z",
  round2: "2027-03-08T12:00:00.000Z",
  afterRound2: "2027-03-09T12:00:00.000Z",
};

export const fullDraft: CompetitionDraft = {
  ...emptyDraft,
  title: "Spring Hackathon",
  kind: "hackathon",
  summary: "Build something useful in a weekend.",
  description: "Teams build a working prototype.",
  registrationOpensAt: "2027-03-01T00:00:00.000Z",
  registrationClosesAt: "2027-03-05T00:00:00.000Z",
  startsAt: "2027-03-06T00:00:00.000Z",
  endsAt: "2027-03-10T00:00:00.000Z",
  minTeamSize: 2,
  maxTeamSize: 3,
  contactName: "Priya",
  contactEmail: "events@example.test",
};

export const twoRounds: RoundInput[] = [
  { title: "Idea", kind: "submission", instructions: "", externalUrl: "", startsAt: "2027-03-06T00:00:00.000Z", endsAt: "2027-03-07T00:00:00.000Z" },
  { title: "Final", kind: "submission", instructions: "", externalUrl: "", startsAt: "2027-03-08T00:00:00.000Z", endsAt: "2027-03-09T00:00:00.000Z" },
];

export async function addVerifiedOrganisation(db: Database, owner: Viewer) {
  const { id } = await createOrganisation(db, owner, { name: "Test College", type: "college", website: "", description: "" });
  await decideOrganisation(db, admin, { organisationId: id, verified: true, reason: "" });
  return id;
}

export async function addDraft(db: Database, owner: Viewer, organisationId: string, changes: Partial<CompetitionDraft> = {}, rounds = twoRounds) {
  const draft = { ...fullDraft, ...changes };
  const { id } = await createCompetition(db, owner, { organisationId, title: draft.title, kind: draft.kind });
  await saveCompetition(db, owner, id, { draft, rounds });
  return id;
}

export async function publish(db: Database, owner: Viewer, competitionId: string) {
  await sendForReview(db, owner, competitionId);
  await decideCompetition(db, admin, { competitionId, approved: true, reason: "" });
  return getMyCompetition(db, owner, competitionId);
}

export async function enter(db: Database, viewer: Viewer, slug: string, teamName = "Rockets") {
  const { entryId } = await register(db, viewer, { slug, teamName, agreed: true, profile: studentProfile(viewer) });
  const entry = await getMyEntry(db, viewer, entryId);
  const token = entry.invites.find((invite) => invite.email === null)?.url.split("/").at(-1) ?? "";
  return { entryId, token };
}

export async function enterTeam(db: Database, slug: string, people: Viewer[], teamName?: string) {
  const [leader, ...others] = people;
  if (!leader) throw new Error("A team needs a leader.");
  const team = await enter(db, leader, slug, teamName);
  for (const person of others) await acceptInvite(db, person, team.token, studentProfile(person));
  return team;
}
