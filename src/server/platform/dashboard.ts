import { and, asc, eq, inArray } from "drizzle-orm";

import type { EntrySummary, EntryView, OrganiserEntryView, Outcome } from "@/lib/platform/types";
import type { Database } from "@/server/db";
import { competitionRounds, competitions, entries, entryMembers, teamInvites } from "@/server/platform-schema";
import { competitionPhase, competitionStatus } from "@/server/platform/competition-rules";
import { loadRounds, memberCounts, requireOwnCompetition, toRoundView, type CompetitionRow, type RoundRow } from "@/server/platform/competition-store";
import { inviteUrl, membersNeeded, requireMyEntry } from "@/server/platform/entries";
import { registrationProblem } from "@/server/platform/entry-rules";
import { isStillIn, latestResults, loadSubmissions, toSubmissionView, type PublishedResults } from "@/server/platform/results";
import type { Viewer } from "@/server/platform/viewer";

export async function getMyEntry(db: Database, viewer: Viewer, entryId: string): Promise<EntryView> {
  const { entry, competition, member } = await requireMyEntry(db, viewer, entryId);
  const now = new Date();
  const members = await db
    .select()
    .from(entryMembers)
    .where(eq(entryMembers.entryId, entry.id))
    .orderBy(asc(entryMembers.joinedAt), asc(entryMembers.id));
  const isLeader = member.role === "leader";
  const canChangeTeam = registrationProblem(competition, now) === null;
  const invites = isLeader
    ? await db
        .select()
        .from(teamInvites)
        .where(and(eq(teamInvites.entryId, entry.id), inArray(teamInvites.status, ["pending", "declined"])))
        .orderBy(asc(teamInvites.createdAt))
    : [];
  const rounds = await loadRounds(db, competition.id);
  const results = await latestResults(db, rounds.map((round) => round.id));
  const received = new Map((await loadSubmissions(db, { entryId: entry.id })).map((row) => [row.submission.roundId, row]));
  const missing = membersNeeded(competition, members.length);

  return {
    id: entry.id,
    teamName: entry.teamName,
    confirmed: missing === 0,
    membersNeeded: missing,
    isLeader,
    canChangeTeam,
    members: members.map((row) => ({
      userId: row.userId,
      name: row.sharedName,
      isLeader: row.role === "leader",
      isYou: row.userId === viewer.id,
    })),
    invites: invites.map((invite) => ({
      id: invite.id,
      email: invite.email,
      url: inviteUrl(invite.token),
      status: invite.status === "declined" ? "declined" : "pending",
    })),
    competition: {
      slug: competition.slug,
      title: competition.title,
      status: competitionStatus(competition.status),
      statusReason: competition.statusReason,
      phase: competitionPhase(competition, now),
      registrationClosesAt: competition.registrationClosesAt?.toISOString() ?? null,
      minTeamSize: competition.minTeamSize,
      maxTeamSize: competition.maxTeamSize,
    },
    rounds: rounds.map((round) => {
      const published = results.get(round.id);
      const outcome = published?.outcomes[entry.id];
      const submission = received.get(round.id);
      return {
        ...toRoundView(round),
        timing: round.startsAt && round.startsAt > now ? "before" : round.endsAt && round.endsAt <= now ? "after" : "open",
        canTakePart: missing === 0 && isStillIn(entry.id, round, rounds, results),
        submission: submission ? toSubmissionView(submission) : null,
        result:
          published && outcome
            ? { outcome, publishedAt: published.publishedAt.toISOString(), correctionReason: published.correctionReason }
            : null,
      };
    }),
  };
}

function nextDeadline(competition: CompetitionRow, rounds: RoundRow[], entry: { id: string; missing: number }, now: Date, stillIn: (round: RoundRow) => boolean) {
  if (competition.status !== "published") return null;
  if (entry.missing > 0) {
    const closes = competition.registrationClosesAt;
    return closes && closes > now ? { label: "Complete your team", at: closes.toISOString() } : null;
  }
  const round = rounds.find((item) => item.endsAt && item.endsAt > now && stillIn(item));
  return round?.endsAt ? { label: `${round.title} closes`, at: round.endsAt.toISOString() } : null;
}

function latestResultOf(entryId: string, rounds: RoundRow[], results: Map<string, PublishedResults>) {
  let latest: { round: string; outcome: Outcome } | null = null;
  for (const round of rounds) {
    const outcome = results.get(round.id)?.outcomes[entryId];
    if (outcome) latest = { round: round.title, outcome };
  }
  return latest;
}

/** ISO dates sort as text; entries with nothing due go last. */
function deadlineOrder(summary: EntrySummary) {
  return summary.nextDeadline?.at ?? "9999";
}

/** Every entry this person is in, with the nearest deadline first. */
export async function listMyEntries(db: Database, viewer: Viewer): Promise<EntrySummary[]> {
  const now = new Date();
  const mine = await db
    .select({ entry: entries, competition: competitions })
    .from(entryMembers)
    .innerJoin(entries, eq(entryMembers.entryId, entries.id))
    .innerJoin(competitions, eq(entries.competitionId, competitions.id))
    .where(and(eq(entryMembers.userId, viewer.id), eq(entries.status, "active")));
  if (mine.length === 0) return [];
  const counts = await memberCounts(db, mine.map((row) => row.entry.id));
  const allRounds = await db
    .select()
    .from(competitionRounds)
    .where(inArray(competitionRounds.competitionId, mine.map((row) => row.competition.id)))
    .orderBy(asc(competitionRounds.position));
  const results = await latestResults(db, allRounds.map((round) => round.id));

  const summaries = mine.map(({ entry, competition }): EntrySummary => {
    const rounds = allRounds.filter((round) => round.competitionId === competition.id);
    const missing = membersNeeded(competition, counts.get(entry.id) ?? 0);
    return {
      id: entry.id,
      competitionSlug: competition.slug,
      competitionTitle: competition.title,
      teamName: entry.teamName,
      confirmed: missing === 0,
      membersNeeded: missing,
      phase: competitionPhase(competition, now),
      nextDeadline: nextDeadline(competition, rounds, { id: entry.id, missing }, now, (round) => isStillIn(entry.id, round, rounds, results)),
      latestResult: latestResultOf(entry.id, rounds, results),
    };
  });
  return summaries.toSorted((left, right) => deadlineOrder(left).localeCompare(deadlineOrder(right)));
}

/** The viewer's own entry for a competition page, if they have one. */
export async function findMyEntryId(db: Database, viewer: Viewer, slug: string) {
  const [row] = await db
    .select({ id: entryMembers.entryId })
    .from(entryMembers)
    .innerJoin(competitions, eq(entryMembers.competitionId, competitions.id))
    .where(and(eq(entryMembers.userId, viewer.id), eq(competitions.slug, slug)))
    .limit(1);
  return row?.id ?? null;
}

export async function listEntriesForOrganiser(db: Database, viewer: Viewer, competitionId: string): Promise<OrganiserEntryView[]> {
  const { competition } = await requireOwnCompetition(db, viewer, competitionId);
  const rows = await db
    .select({ entry: entries, member: entryMembers })
    .from(entries)
    .innerJoin(entryMembers, eq(entryMembers.entryId, entries.id))
    .where(and(eq(entries.competitionId, competition.id), eq(entries.status, "active")))
    .orderBy(asc(entries.createdAt), asc(entries.id), asc(entryMembers.role), asc(entryMembers.joinedAt));
  const rounds = await loadRounds(db, competition.id);
  const results = await latestResults(db, rounds.map((round) => round.id));
  const views = new Map<string, OrganiserEntryView>();
  for (const { entry, member } of rows) {
    const view = views.get(entry.id) ?? {
      id: entry.id,
      teamName: entry.teamName,
      confirmed: false,
      registeredAt: entry.createdAt.toISOString(),
      latestResult: latestResultOf(entry.id, rounds, results),
      members: [],
    };
    view.members.push({
      userId: member.userId,
      name: member.sharedName,
      email: member.sharedEmail,
      occupation: member.sharedOccupation,
      institution: member.sharedInstitution,
      course: member.sharedCourse ?? "",
      graduationYear: member.sharedGraduationYear,
      isLeader: member.role === "leader",
    });
    view.confirmed = view.members.length >= competition.minTeamSize;
    views.set(entry.id, view);
  }
  return [...views.values()];
}
