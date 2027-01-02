import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

import type { CompetitionView } from "@/lib/platform/types";
import { emailMessages, users, userSessions } from "@/server/platform-schema";
import {
  cancelCompetition,
  createCompetition,
  deleteDraft,
  getMyCompetition,
  listMyCompetitions,
  saveCompetition,
  sendForReview,
  withdrawFromReview,
} from "@/server/platform/competitions";
import { getMyEntry, listEntriesForOrganiser, listMyEntries } from "@/server/platform/dashboard";
import { inviteByEmail, leaveEntry, organiserRemoveMember, removeTeammate, revokeInvite } from "@/server/platform/entries";
import { countAttempt } from "@/server/platform/limits";
import { queueEmail, retryFailedEmails, sendDueEmails } from "@/server/platform/mailer";
import { deleteUserData, searchUsers, setUserBlock } from "@/server/platform/moderation";
import { updateOrganisation } from "@/server/platform/organisations";
import { getProfile, setDeletionRequest } from "@/server/platform/profiles";
import { getRoundDesk, publishResults, resultHistory, setOutcomes } from "@/server/platform/results";
import { fileLinkIsValid, fileUrl } from "@/server/platform/storage";
import { submitWork } from "@/server/platform/submissions";
import type { Viewer } from "@/server/platform/viewer";
import { addUser, openTestDatabase, setClock } from "@/server/test/database";
import { addDraft, addVerifiedOrganisation, admin, enterTeam, fullDraft, publish, times, twoRounds } from "@/server/test/scenario";

let test: Awaited<ReturnType<typeof openTestDatabase>>;
let owner: Viewer;
let rival: Viewer;
let leader: Viewer;
let member: Viewer;
let organisationId: string;
let live: CompetitionView;
let entryId: string;
let roundId: string;

beforeAll(async () => {
  test = await openTestDatabase();
  setClock(times.beforeOpen);
  owner = await addUser(test.db, "Olive Owner");
  rival = await addUser(test.db, "Rita Rival");
  leader = await addUser(test.db, "Lea Leader");
  member = await addUser(test.db, "Mo Member");
  organisationId = await addVerifiedOrganisation(test.db, owner);
  const rivalOrganisation = await addVerifiedOrganisation(test.db, rival);
  await addDraft(test.db, rival, rivalOrganisation);
  live = await publish(test.db, owner, await addDraft(test.db, owner, organisationId));
  roundId = live.rounds[0]?.id ?? "";
  setClock(times.open);
  entryId = (await enterTeam(test.db, live.slug, [leader, member])).entryId;
});
afterAll(async () => {
  vi.useRealTimers();
  await test.close();
});

describe("another organiser", () => {
  const attempts: [string, () => Promise<unknown>][] = [
    ["open the competition", () => getMyCompetition(test.db, rival, live.id)],
    ["change it", () => saveCompetition(test.db, rival, live.id, { draft: fullDraft, rounds: twoRounds })],
    ["send it for review", () => sendForReview(test.db, rival, live.id)],
    ["withdraw it", () => withdrawFromReview(test.db, rival, live.id)],
    ["cancel it", () => cancelCompetition(test.db, rival, live.id, "x")],
    ["delete it", () => deleteDraft(test.db, rival, live.id)],
    ["add one under the same organisation", () => createCompetition(test.db, rival, { organisationId, title: "x", kind: "quiz" })],
    ["edit the organisation", () => updateOrganisation(test.db, rival, organisationId, { name: "x", type: "other", website: "", description: "" })],
    ["list registrations", () => listEntriesForOrganiser(test.db, rival, live.id)],
    ["remove a participant", () => organiserRemoveMember(test.db, rival, { competitionId: live.id, entryId, userId: member.id, reason: "x" })],
    ["open submissions", () => getRoundDesk(test.db, rival, live.id, roundId)],
    ["set outcomes", () => setOutcomes(test.db, rival, { competitionId: live.id, roundId, entryIds: [entryId], outcome: "out" })],
    ["publish results", () => publishResults(test.db, rival, { competitionId: live.id, roundId, reason: "x" })],
    ["read the result history", () => resultHistory(test.db, rival, live.id, roundId)],
  ];
  it.each(attempts)("cannot %s", async (_name, attempt) => {
    await expect(attempt()).rejects.toMatchObject({ code: "not_found" });
  });

  it("sees only their own competitions", async () => {
    expect((await listMyCompetitions(test.db, rival)).map((row) => row.id)).not.toContain(live.id);
  });
});

describe("someone outside the team", () => {
  const work = { body: "x", links: [], file: null, keepFile: false };
  const attempts: [string, () => Promise<unknown>][] = [
    ["open the entry", () => getMyEntry(test.db, rival, entryId)],
    ["leave it", () => leaveEntry(test.db, rival, entryId)],
    ["remove a member", () => removeTeammate(test.db, rival, entryId, member.id)],
    ["invite people", () => inviteByEmail(test.db, rival, entryId, "x@example.test")],
    ["change invitations", () => revokeInvite(test.db, rival, entryId, "x")],
    ["submit for it", () => submitWork(test.db, rival, { entryId, roundId, ...work })],
    ["open it as the organiser", () => getMyEntry(test.db, owner, entryId)],
  ];
  it.each(attempts)("cannot %s", async (_name, attempt) => {
    await expect(attempt()).rejects.toMatchObject({ code: "not_found" });
  });

  it("does not see it in their own list", async () => {
    expect(await listMyEntries(test.db, rival)).toEqual([]);
  });
});

describe("a team member who is not the leader", () => {
  it("cannot invite, remove people or see invitation links", async () => {
    await expect(inviteByEmail(test.db, member, entryId, "x@example.test")).rejects.toMatchObject({ code: "forbidden" });
    await expect(removeTeammate(test.db, member, entryId, leader.id)).rejects.toMatchObject({ code: "forbidden" });
    expect((await getMyEntry(test.db, member, entryId)).invites).toEqual([]);
  });
});

describe("file links", () => {
  it("work only as issued, and only for 15 minutes", () => {
    const url = new URL(fileUrl("file-1"), "https://example.test");
    const [expires, signature] = [url.searchParams.get("expires"), url.searchParams.get("signature")];
    expect(fileLinkIsValid("file-1", expires, signature)).toBe(true);
    expect(fileLinkIsValid("file-2", expires, signature)).toBe(false);
    expect(fileLinkIsValid("file-1", String(Number(expires) + 1), signature)).toBe(false);
    setClock("2027-03-02T00:16:00.000Z");
    expect(fileLinkIsValid("file-1", expires, signature)).toBe(false);
    setClock(times.open);
  });
});

describe("limits", () => {
  it("block after the allowed number and open again later", async () => {
    const limit = { max: 3, windowMinutes: 10 };
    const attempt = () => countAttempt(test.db, "test:bucket", limit);
    await Promise.all([attempt(), attempt(), attempt()]);
    await expect(attempt()).rejects.toMatchObject({ code: "too_many" });
    setClock("2027-03-02T00:11:00.000Z");
    await expect(attempt()).resolves.toBeUndefined();
    setClock(times.open);
  });
});

describe("accounts", () => {
  it("are signed out when blocked", async () => {
    const person = await addUser(test.db, "Bo Blocked");
    const now = new Date();
    await test.db.insert(userSessions).values({
      id: crypto.randomUUID(), userId: person.id, token: "t", expiresAt: new Date(now.getTime() + 1e9), createdAt: now, updatedAt: now,
    });
    await setUserBlock(test.db, admin, { userId: person.id, blocked: true, reason: "Spam" });
    expect(await test.db.select().from(userSessions).where(eq(userSessions.userId, person.id))).toEqual([]);
    expect(await searchUsers(test.db, person.email)).toMatchObject([{ blockedReason: "Spam" }]);
  });

  it("lose their personal details on deletion, but only when the person asked", async () => {
    await expect(deleteUserData(test.db, admin, member.id)).rejects.toMatchObject({ code: "conflict" });
    await setDeletionRequest(test.db, member, true);
    expect((await getProfile(test.db, member)).deletionRequested).toBe(true);
    await deleteUserData(test.db, admin, member.id);
    const [entry] = await listEntriesForOrganiser(test.db, owner, live.id);
    expect(entry?.members.map((row) => row.name)).toEqual(["Lea Leader", "Deleted user"]);
    expect(JSON.stringify(entry)).not.toContain(member.email);
    const [row] = await test.db.select().from(users).where(eq(users.id, member.id));
    expect(row?.email).not.toBe(member.email);
  });

  it("cannot be deleted while they still run a competition", async () => {
    await setDeletionRequest(test.db, owner, true);
    await expect(deleteUserData(test.db, admin, owner.id)).rejects.toThrow(/still run/);
  });
});

describe("emails", () => {
  it("are retried after a failure, listed as failed, and sent once each", async () => {
    const send = vi.spyOn(globalThis, "fetch");
    vi.stubEnv("BREVO_API_KEY", "key");
    vi.stubEnv("BREVO_SENDER_EMAIL", "from@example.test");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await test.db.delete(emailMessages);

    await queueEmail(test.db, "to@example.test", {
      template: "test",
      subject: "Hi",
      lines: ["<b>Hello</b>"],
    });

    const status = async () => (await test.db.select().from(emailMessages))[0];
    expect((await status())?.html).toContain("&lt;b&gt;Hello&lt;/b&gt;");

    send.mockImplementation(async () =>
      Response.json({ message: "Daily limit reached" }, { status: 402 }),
    );

    for (let hour = 1; hour <= 5; hour += 1) {
      await sendDueEmails(test.db);
      setClock(`2027-03-02T0${hour}:00:00.000Z`);
    }

    expect(await status()).toMatchObject({
      status: "failed",
      attempts: 5,
      lastError: "Daily limit reached",
    });

    send.mockClear();
    send.mockImplementation(async () =>
      Response.json({ messageId: "1" }, { status: 201 }),
    );

    expect(await retryFailedEmails(test.db)).toBe(1);
    await Promise.all([
      sendDueEmails(test.db),
      sendDueEmails(test.db),
      sendDueEmails(test.db),
    ]);

    expect(send).toHaveBeenCalledTimes(1);
    expect(await status()).toMatchObject({ status: "sent", html: "" });

    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sends password emails before 100 waiting result emails", async () => {
    const send = vi.spyOn(globalThis, "fetch");
    vi.stubEnv("BREVO_API_KEY", "key");
    vi.stubEnv("BREVO_SENDER_EMAIL", "from@example.test");

    const sentSubjects: string[] = [];

    send.mockImplementation(async (_input, init) => {
      const payload: { subject: string } = JSON.parse(typeof init?.body === "string" ? init.body : "{}");
      sentSubjects.push(payload.subject);
      return Response.json({ messageId: "1" }, { status: 201 });
    });

    await test.db.delete(emailMessages);

    await queueEmail(
      test.db,
      Array.from({ length: 100 }, (_, index) => `result${index}@example.test`),
      {
        template: "result",
        subject: "Competition result",
        lines: ["Your result is ready."],
      },
    );

    await queueEmail(test.db, "password@example.test", {
      template: "reset_password",
      subject: "Reset password",
      lines: ["Reset your password."],
    });
    await queueEmail(test.db, "verify@example.test", {
      template: "verify_email",
      subject: "Verify email",
      lines: ["Verify your email."],
    });

    await sendDueEmails(test.db);

    expect(sentSubjects).toHaveLength(102);
    expect(sentSubjects.slice(0, 2).toSorted()).toEqual(["Reset password", "Verify email"]);
    expect(
      sentSubjects.slice(2).every(
        (subject) => subject === "Competition result",
      ),
    ).toBe(true);

    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
});