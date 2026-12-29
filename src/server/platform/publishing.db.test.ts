import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

import { emailMessages } from "@/server/platform-schema";
import { adminActivityLog, adminUsers } from "@/server/schema";
import {
  cancelCompetition,
  createCompetition,
  deleteDraft,
  getMyCompetition,
  getPublicCompetition,
  listPublicCompetitions,
  saveCompetition,
  sendForReview,
} from "@/server/platform/competitions";
import { decideCompetition, decideOrganisation, reviewQueue, setTakedown } from "@/server/platform/moderation";
import { createOrganisation, updateOrganisation } from "@/server/platform/organisations";
import type { Viewer } from "@/server/platform/viewer";
import { addUser, openTestDatabase, setClock } from "@/server/test/database";
import { addDraft, addVerifiedOrganisation, admin, enterTeam, fullDraft, publish, times, twoRounds } from "@/server/test/scenario";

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

const emailsTo = async (address: string) =>
  (await test.db.select().from(emailMessages).where(eq(emailMessages.recipient, address))).map((row) => row.template);

describe("organisations", () => {
  it("need a confirmed email address", async () => {
    const newcomer = await addUser(test.db, "Nina New", { verified: false });
    await expect(
      createOrganisation(test.db, newcomer, { name: "X", type: "other", website: "", description: "" }),
    ).rejects.toMatchObject({ code: "forbidden" });
  });

  it("go back to unverified when the name changes, but not for other edits", async () => {
    const person = await addUser(test.db, "Rena Rename");
    const id = await addVerifiedOrganisation(test.db, person);
    const input = { name: "Test College", type: "college" as const, website: "https://example.test", description: "About us" };
    await updateOrganisation(test.db, person, id, input);
    expect((await reviewQueue(test.db)).organisations.map((row) => row.id)).not.toContain(id);
    await updateOrganisation(test.db, person, id, { ...input, name: "Famous University" });
    expect((await reviewQueue(test.db)).organisations.map((row) => row.id)).toContain(id);
  });
});

describe("drafts", () => {
  it("save incomplete, but are not accepted for review", async () => {
    const { id } = await createCompetition(test.db, owner, { organisationId, title: "Half done", kind: "quiz" });
    await expect(sendForReview(test.db, owner, id)).rejects.toMatchObject({
      code: "invalid",
      fields: { summary: expect.any(String), registrationClosesAt: expect.any(String), rounds: expect.any(String) },
    });
  });

  it("refuse a first round that ends while people can still register", async () => {
    const { id } = await createCompetition(test.db, owner, { organisationId, title: "Dead round", kind: "quiz" });
    const early = { ...fullDraft, startsAt: "2027-03-02T00:00:00.000Z" };
    const rounds = twoRounds.map((round, index) =>
      index === 0 ? { ...round, startsAt: "2027-03-03T00:00:00.000Z", endsAt: early.registrationClosesAt } : round,
    );
    await expect(saveCompetition(test.db, owner, id, { draft: early, rounds })).rejects.toMatchObject({
      fields: { "rounds.0.endsAt": expect.any(String) },
    });
  });

  it("refuse rounds whose dates break the order", async () => {
    const { id } = await createCompetition(test.db, owner, { organisationId, title: "Bad dates", kind: "quiz" });
    const [first, second] = twoRounds;
    if (!first || !second) throw new Error("Two rounds are needed.");
    const overlapping = [first, { ...second, startsAt: "2027-03-06T12:00:00.000Z" }];
    await expect(saveCompetition(test.db, owner, id, { draft: fullDraft, rounds: overlapping })).rejects.toMatchObject({
      fields: { "rounds.1.startsAt": expect.any(String) },
    });
  });

  it("keep, reorder and drop rounds by id", async () => {
    const id = await addDraft(test.db, owner, organisationId);
    const saved = await getMyCompetition(test.db, owner, id);
    const renamed = saved.rounds.map((round) => ({ ...round, title: `${round.title} round` }));
    await saveCompetition(test.db, owner, id, { draft: fullDraft, rounds: renamed.slice(0, 1) });
    const after = await getMyCompetition(test.db, owner, id);
    expect(after.rounds).toMatchObject([{ id: saved.rounds[0]?.id, title: "Idea round" }]);
  });

  it("cannot take over a round from another competition", async () => {
    const other = await getMyCompetition(test.db, owner, await addDraft(test.db, owner, organisationId));
    const id = await addDraft(test.db, owner, organisationId);
    await expect(saveCompetition(test.db, owner, id, { draft: fullDraft, rounds: other.rounds })).rejects.toMatchObject({
      code: "not_found",
    });
  });
});

describe("review", () => {
  it("keeps a listing private until an admin approves it", async () => {
    const id = await addDraft(test.db, owner, organisationId, { title: "Private until approved" });
    const { slug } = await getMyCompetition(test.db, owner, id);
    await expect(getPublicCompetition(test.db, slug)).rejects.toMatchObject({ code: "not_found" });
    await sendForReview(test.db, owner, id);
    await expect(getPublicCompetition(test.db, slug)).rejects.toMatchObject({ code: "not_found" });
    await decideCompetition(test.db, admin, { competitionId: id, approved: true, reason: "" });
    expect((await getPublicCompetition(test.db, slug)).title).toBe("Private until approved");
    expect(await emailsTo(owner.email)).toContain("listing_approved");
  });

  it("needs a reason to reject, and shows it to the organiser", async () => {
    const id = await addDraft(test.db, owner, organisationId);
    await sendForReview(test.db, owner, id);
    await expect(decideCompetition(test.db, admin, { competitionId: id, approved: false, reason: "" })).rejects.toMatchObject({
      code: "invalid",
    });
    await decideCompetition(test.db, admin, { competitionId: id, approved: false, reason: "Add the judging rules." });
    expect(await getMyCompetition(test.db, owner, id)).toMatchObject({ status: "draft", statusReason: "Add the judging rules." });
    const log = await test.db.select().from(adminActivityLog).where(eq(adminActivityLog.entityId, id));
    expect(log).toMatchObject([{ action: "competition_rejected", actorEmail: admin.email }]);
  });

  it("refuses listings from an organisation that is not verified", async () => {
    const person = await addUser(test.db, "Una Unverified");
    const { id: unverified } = await createOrganisation(test.db, person, { name: "Shady", type: "other", website: "", description: "" });
    const id = await addDraft(test.db, person, unverified);
    await sendForReview(test.db, person, id);
    await expect(decideCompetition(test.db, admin, { competitionId: id, approved: true, reason: "" })).rejects.toMatchObject({
      code: "conflict",
    });
    await decideOrganisation(test.db, admin, { organisationId: unverified, verified: false, reason: "No website." });
    await decideOrganisation(test.db, admin, { organisationId: unverified, verified: true, reason: "" });
    expect(await emailsTo(person.email)).toEqual(expect.arrayContaining(["organisation_rejected", "organisation_verified"]));
    await decideCompetition(test.db, admin, { competitionId: id, approved: true, reason: "" });
  });

  it("tells the staff who can approve it, and nobody else", async () => {
    const now = new Date().toISOString();
    const staff = { name: "Staff", passwordHash: "x", passwordSalt: "x", createdAt: now, updatedAt: now };
    await test.db.insert(adminUsers).values([
      { ...staff, id: crypto.randomUUID(), email: "reviewer@example.test", role: "super_admin", status: "active" },
      { ...staff, id: crypto.randomUUID(), email: "left@example.test", role: "super_admin", status: "suspended" },
      { ...staff, id: crypto.randomUUID(), email: "support@example.test", role: "support", status: "active" },
    ]);
    await sendForReview(test.db, owner, await addDraft(test.db, owner, organisationId));
    expect(await emailsTo("reviewer@example.test")).toEqual(["listing_waiting"]);
    expect(await emailsTo("left@example.test")).toEqual([]);
    expect(await emailsTo("support@example.test")).toEqual([]);
  });

  it("locks the listing while an admin is looking at it", async () => {
    const id = await addDraft(test.db, owner, organisationId);
    await sendForReview(test.db, owner, id);
    await expect(saveCompetition(test.db, owner, id, { draft: fullDraft, rounds: twoRounds })).rejects.toMatchObject({ code: "conflict" });
  });
});

describe("live competitions", () => {
  it("tell everyone registered about a date change, and protect their team size", async () => {
    const live = await publish(test.db, owner, await addDraft(test.db, owner, organisationId));
    const team = [await addUser(test.db, "Lena Live"), await addUser(test.db, "Leo Live")];
    setClock(times.open);
    await enterTeam(test.db, live.slug, team);
    const change = (changes: Partial<typeof fullDraft>) =>
      saveCompetition(test.db, owner, live.id, { draft: { ...fullDraft, ...changes }, rounds: live.rounds });

    await expect(change({ minTeamSize: 3 })).rejects.toMatchObject({ fields: { minTeamSize: expect.any(String) } });
    expect(await change({ description: "Clearer wording." })).toEqual({ notified: 0 });
    expect(await change({ registrationClosesAt: "2027-03-05T18:00:00.000Z" })).toEqual({ notified: 2 });
    expect(await emailsTo(team[0]?.email ?? "")).toContain("competition_changed");
    expect((await getPublicCompetition(test.db, live.slug)).slug).toBe(live.slug);
  });

  it("stay visible after they are cancelled, and email everyone", async () => {
    const live = await publish(test.db, owner, await addDraft(test.db, owner, organisationId));
    const team = [await addUser(test.db, "Cara Cancel"), await addUser(test.db, "Cy Cancel")];
    setClock(times.open);
    await enterTeam(test.db, live.slug, team);
    await cancelCompetition(test.db, owner, live.id, "The venue flooded.");
    expect(await getPublicCompetition(test.db, live.slug)).toMatchObject({ phase: "cancelled", statusReason: "The venue flooded." });
    expect(await emailsTo(team[1]?.email ?? "")).toContain("competition_cancelled");
  });

  it("disappear when an admin takes them down, and come back as they were", async () => {
    const live = await publish(test.db, owner, await addDraft(test.db, owner, organisationId));
    await cancelCompetition(test.db, owner, live.id, "Not enough judges.");
    await setTakedown(test.db, admin, { competitionId: live.id, removed: true, reason: "Reported." });
    await expect(getPublicCompetition(test.db, live.slug)).rejects.toMatchObject({ code: "not_found" });
    await setTakedown(test.db, admin, { competitionId: live.id, removed: false, reason: "Report was wrong." });
    expect(await getPublicCompetition(test.db, live.slug)).toMatchObject({ status: "cancelled", statusReason: "Not enough judges." });
  });

  it("tell the organiser and participants about a takedown", async () => {
    const live = await publish(test.db, owner, await addDraft(test.db, owner, organisationId));
    const team = [await addUser(test.db, "Tia Taken"), await addUser(test.db, "Tom Taken")];
    setClock(times.open);
    await enterTeam(test.db, live.slug, team);
    await setTakedown(test.db, admin, { competitionId: live.id, removed: true, reason: "Reported." });
    await setTakedown(test.db, admin, { competitionId: live.id, removed: false, reason: "Report was wrong." });
    for (const person of [owner, ...team]) {
      expect(await emailsTo(person.email)).toEqual(expect.arrayContaining(["listing_taken_down", "listing_restored"]));
    }
    expect((await getPublicCompetition(test.db, live.slug)).registeredCount).toBe(2);
  });

  it("cannot be deleted", async () => {
    const live = await publish(test.db, owner, await addDraft(test.db, owner, organisationId));
    await expect(deleteDraft(test.db, owner, live.id)).rejects.toMatchObject({ code: "conflict" });
  });
});

describe("the public list", () => {
  it("separates open from closed and searches titles literally", async () => {
    await publish(test.db, owner, await addDraft(test.db, owner, organisationId, { title: "Findable 100% Quiz" }));
    const list = (query: string, show: "open" | "closed" | "all") =>
      listPublicCompetitions(test.db, { query, show, page: 1, pageSize: 50 });
    expect((await list("findable 100%", "open")).items.map((item) => item.title)).toEqual(["Findable 100% Quiz"]);
    expect((await list("findable_100", "all")).total).toBe(0);
    const only = async (filter: { kind?: "quiz" | "hackathon"; mode?: "online" | "offline" }) =>
      (await listPublicCompetitions(test.db, { query: "findable", show: "all", page: 1, pageSize: 50, ...filter })).total;
    expect([await only({ kind: "hackathon", mode: "online" }), await only({ kind: "quiz" }), await only({ mode: "offline" })]).toEqual([1, 0, 0]);
    setClock(times.closed);
    expect((await list("findable", "open")).total).toBe(0);
    expect((await list("findable", "closed")).items).toMatchObject([{ phase: "closed" }]);
  });
});
