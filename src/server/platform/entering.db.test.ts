import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { CompetitionDraft, CompetitionView } from "@/lib/platform/types";
import { competitionLog, emailMessages, entryMembers } from "@/server/platform-schema";
import { getMyEntry, listEntriesForOrganiser, listMyEntries } from "@/server/platform/dashboard";
import {
  acceptInvite,
  declineInvite,
  getInvite,
  inviteByEmail,
  leaveEntry,
  organiserRemoveMember,
  register,
  removeTeammate,
  revokeInvite,
} from "@/server/platform/entries";
import { getProfile } from "@/server/platform/profiles";
import type { Viewer } from "@/server/platform/viewer";
import { addUser, openTestDatabase, setClock, studentProfile } from "@/server/test/database";
import { addDraft, addVerifiedOrganisation, enter, enterTeam, publish, times } from "@/server/test/scenario";

let test: Awaited<ReturnType<typeof openTestDatabase>>;
let owner: Viewer;
let organisationId: string;

beforeAll(async () => {
  test = await openTestDatabase();
  owner = await addUser(test.db, "Olive Owner");
  organisationId = await addVerifiedOrganisation(test.db, owner);
});
afterAll(() => test.close());
beforeEach(() => setClock(times.beforeOpen));
afterEach(() => {
  vi.useRealTimers();
});

async function openCompetition(changes: Partial<CompetitionDraft> = {}): Promise<CompetitionView> {
  const live = await publish(test.db, owner, await addDraft(test.db, owner, organisationId, changes));
  setClock(times.open);
  return live;
}

const signUp = (viewer: Viewer, slug: string, profile = studentProfile(viewer)) =>
  register(test.db, viewer, { slug, teamName: "Rockets", agreed: true, profile });

describe("registering", () => {
  it("tells each refused person which rule they miss", async () => {
    const live = await openCompetition({ eligibleOccupation: "student", minGraduationYear: 2027, maxGraduationYear: 2029 });
    const person = await addUser(test.db, "Eli Gible");
    const unverified = await addUser(test.db, "Vera Unverified", { verified: false });
    const attempt = (changes: Partial<ReturnType<typeof studentProfile>>) =>
      signUp(person, live.slug, studentProfile(person, changes));

    await expect(signUp(unverified, live.slug)).rejects.toThrow(/Confirm your email/);
    await expect(attempt({ dateOfBirth: "2009-03-03" })).rejects.toThrow(/18 or older/);
    await expect(attempt({ occupation: "professional" })).rejects.toThrow(/only for students/);
    await expect(attempt({ graduationYear: 2031 })).rejects.toThrow(/between 2027 and 2029/);
    await expect(signUp(owner, live.slug)).rejects.toThrow(/you organise/);
    // Turns 18 on this very day.
    await expect(attempt({ dateOfBirth: "2009-03-02" })).resolves.toHaveProperty("entryId");
  });

  it("follows the server's clock at both ends", async () => {
    const live = await openCompetition();
    const person = await addUser(test.db, "Tim Early");
    setClock(times.beforeOpen);
    await expect(signUp(person, live.slug)).rejects.toThrow(/not opened yet/);
    setClock("2027-03-05T00:00:00.000Z");
    await expect(signUp(person, live.slug)).rejects.toThrow(/closed/);
    setClock("2027-03-04T23:59:59.000Z");
    await expect(signUp(person, live.slug)).resolves.toHaveProperty("entryId");
  });

  it("allows one entry per person, even when two requests arrive together", async () => {
    const live = await openCompetition();
    const person = await addUser(test.db, "Dora Double");
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => signUp(person, live.slug)));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    for (const result of results) {
      if (result.status === "rejected") expect(result.reason).toMatchObject({ code: "conflict" });
    }
    expect(await listEntriesForOrganiser(test.db, owner, live.id)).toHaveLength(1);
  });

  it("confirms a solo entry at once and saves the profile for next time", async () => {
    const live = await openCompetition({ minTeamSize: 1, maxTeamSize: 1 });
    const person = await addUser(test.db, "Sol Solo");
    const { entryId } = await signUp(person, live.slug);
    expect(await getMyEntry(test.db, person, entryId)).toMatchObject({ confirmed: true, teamName: null, invites: [] });
    expect(await getProfile(test.db, person)).toMatchObject({ institution: "Test College", graduationYear: 2028 });
  });
});

describe("teams", () => {
  it("are confirmed at the smallest size and never pass the largest", async () => {
    const live = await openCompetition();
    const [leader, second] = [await addUser(test.db, "Lea Leader"), await addUser(test.db, "Sam Second")];
    const { entryId, token } = await enter(test.db, leader, live.slug);
    expect(await getMyEntry(test.db, leader, entryId)).toMatchObject({ confirmed: false, membersNeeded: 1 });
    await acceptInvite(test.db, second, token, studentProfile(second));
    expect(await getMyEntry(test.db, leader, entryId)).toMatchObject({ confirmed: true, membersNeeded: 0 });

    // One place left, five people at the same moment.
    const crowd = await Promise.all(["A", "B", "C", "D", "E"].map((letter) => addUser(test.db, `Crowd ${letter}`)));
    const results = await Promise.allSettled(crowd.map((person) => acceptInvite(test.db, person, token, studentProfile(person))));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect((await getMyEntry(test.db, leader, entryId)).members).toHaveLength(3);
  });

  it("gain nobody from a declined, cancelled or reused invitation", async () => {
    const live = await openCompetition();
    const people = await Promise.all(["Lead", "Guest", "Other"].map((name) => addUser(test.db, name)));
    const [leader, guest, other] = people;
    if (!leader || !guest || !other) throw new Error("Three people are needed.");
    const { entryId } = await enter(test.db, leader, live.slug);
    const emailed = async (address: string) => {
      await inviteByEmail(test.db, leader, entryId, address);
      const invite = (await getMyEntry(test.db, leader, entryId)).invites.find((entry) => entry.email === address);
      return { id: invite?.id ?? "", token: invite?.url.split("/").at(-1) ?? "" };
    };

    const declined = await emailed(guest.email);
    await declineInvite(test.db, declined.token);
    await expect(acceptInvite(test.db, guest, declined.token, studentProfile(guest))).rejects.toThrow(/declined/);

    const cancelled = await emailed("someone@example.test");
    await revokeInvite(test.db, leader, entryId, cancelled.id);
    await expect(acceptInvite(test.db, guest, cancelled.token, studentProfile(guest))).rejects.toThrow(/no longer valid/);

    const used = await emailed(other.email);
    await acceptInvite(test.db, other, used.token, studentProfile(other));
    await expect(acceptInvite(test.db, guest, used.token, studentProfile(guest))).rejects.toThrow(/already used/);
    expect((await getMyEntry(test.db, leader, entryId)).members).toHaveLength(2);
    const sent = await test.db.select().from(emailMessages).where(eq(emailMessages.recipient, guest.email));
    expect(sent.map((row) => row.template)).toEqual(["team_invitation"]);
  });

  it("pass to the longest-standing member when the leader leaves", async () => {
    const live = await openCompetition();
    const people = await Promise.all(["First", "Next", "Last"].map((name) => addUser(test.db, name)));
    const [first, next, last] = people;
    if (!first || !next || !last) throw new Error("Three people are needed.");
    const { entryId, token } = await enter(test.db, first, live.slug);
    await acceptInvite(test.db, next, token, studentProfile(next));
    setClock("2027-03-02T01:00:00.000Z");
    await acceptInvite(test.db, last, token, studentProfile(last));

    await expect(removeTeammate(test.db, next, entryId, last.id)).rejects.toMatchObject({ code: "forbidden" });
    await leaveEntry(test.db, first, entryId);
    expect((await getMyEntry(test.db, next, entryId)).isLeader).toBe(true);
    await expect(getMyEntry(test.db, first, entryId)).rejects.toMatchObject({ code: "not_found" });
    // Free to enter again after leaving.
    await expect(signUp(first, live.slug)).resolves.toHaveProperty("entryId");
  });

  it("disappear when the last member leaves, and their links stop working", async () => {
    const live = await openCompetition();
    const [leader, late] = [await addUser(test.db, "Gone Leader"), await addUser(test.db, "Late Guest")];
    const { entryId, token } = await enter(test.db, leader, live.slug);
    await leaveEntry(test.db, leader, entryId);
    expect((await getInvite(test.db, token)).problem).toMatch(/no longer valid/);
    await expect(acceptInvite(test.db, late, token, studentProfile(late))).rejects.toMatchObject({ code: "conflict" });
    expect(await listEntriesForOrganiser(test.db, owner, live.id)).toHaveLength(0);
  });

  it("lock when registration closes, except for the organiser, whose change is logged", async () => {
    const live = await openCompetition();
    const team = [await addUser(test.db, "Lock One"), await addUser(test.db, "Lock Two")];
    const late = await addUser(test.db, "Lock Late");
    const { entryId, token } = await enterTeam(test.db, live.slug, team);
    const [leader, member] = team;
    if (!leader || !member) throw new Error("Two people are needed.");
    setClock(times.closed);
    await expect(leaveEntry(test.db, member, entryId)).rejects.toThrow(/locked/);
    await expect(removeTeammate(test.db, leader, entryId, member.id)).rejects.toThrow(/locked/);
    await expect(acceptInvite(test.db, late, token, studentProfile(late))).rejects.toThrow(/closed/);
    await organiserRemoveMember(test.db, owner, { competitionId: live.id, entryId, userId: member.id, reason: "Asked by email" });
    expect(await listEntriesForOrganiser(test.db, owner, live.id)).toMatchObject([{ confirmed: false }]);
    const log = await test.db.select().from(competitionLog).where(eq(competitionLog.action, "member_removed"));
    expect(log[0]?.detail).toContain("Asked by email");
    const templates = async (email: string) =>
      (await test.db.select().from(emailMessages).where(eq(emailMessages.recipient, email))).map((row) => row.template);
    expect(await templates(member.email)).toContain("removed_from_entry");
    expect(await templates(leader.email)).toContain("team_incomplete");
  });
});

describe("the participant's list", () => {
  it("puts the nearest deadline first", async () => {
    const later = await publish(test.db, owner, await addDraft(test.db, owner, organisationId, { title: "Later", minTeamSize: 1 }));
    const sooner = await publish(test.db, owner, await addDraft(test.db, owner, organisationId, { title: "Sooner" }));
    setClock(times.open);
    const person = await addUser(test.db, "Lis Ted");
    await signUp(person, later.slug);
    await signUp(person, sooner.slug);
    expect(await listMyEntries(test.db, person)).toMatchObject([
      { competitionTitle: "Sooner", nextDeadline: { label: "Complete your team" } },
      { competitionTitle: "Later", nextDeadline: { label: "Idea closes" } },
    ]);
  });
});

describe("a last-minute rush", () => {
  it("loses and duplicates nobody", async () => {
    const live = await openCompetition({ minTeamSize: 1, maxTeamSize: 1 });
    const crowd = await Promise.all(Array.from({ length: 100 }, (_, index) => addUser(test.db, `Rush ${index}`)));
    // Everyone clicks twice.
    const results = await Promise.allSettled([...crowd, ...crowd].map((person) => signUp(person, live.slug)));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(100);
    const rows = await test.db.select().from(entryMembers).where(eq(entryMembers.competitionId, live.id));
    expect(new Set(rows.map((row) => row.userId)).size).toBe(100);
    expect(rows).toHaveLength(100);
  });
});
