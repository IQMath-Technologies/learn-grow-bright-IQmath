import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { CompetitionView, RoundInput } from "@/lib/platform/types";
import { emailMessages, resultVersions } from "@/server/platform-schema";
import { cancelCompetition, getPublicCompetition, saveCompetition } from "@/server/platform/competitions";
import { getMyEntry, listEntriesForOrganiser } from "@/server/platform/dashboard";
import { getRoundDesk, publishResults, setOutcomes } from "@/server/platform/results";
import { submitWork } from "@/server/platform/submissions";
import type { Viewer } from "@/server/platform/viewer";
import { addUser, openTestDatabase, setClock } from "@/server/test/database";
import { addDraft, addVerifiedOrganisation, enter, enterTeam, fullDraft, publish, times } from "@/server/test/scenario";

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

interface Team {
  entryId: string;
  leader: Viewer;
}

async function startedCompetition() {
  const live = await publish(test.db, owner, await addDraft(test.db, owner, organisationId));
  setClock(times.open);
  const teams: Team[] = [];
  for (const name of ["Alpha", "Beta"]) {
    const people = [await addUser(test.db, `${name} One`), await addUser(test.db, `${name} Two`)];
    const [leader] = people;
    if (!leader) throw new Error("A leader is needed.");
    teams.push({ entryId: (await enterTeam(test.db, live.slug, people, name)).entryId, leader });
  }
  const [alpha, beta] = teams;
  const [round1, round2] = live.rounds;
  if (!alpha || !beta || !round1 || !round2) throw new Error("Two teams and two rounds are needed.");
  setClock(times.round1);
  return { live, alpha, beta, round1, round2 };
}

const send = (team: Team, roundId: string, body = "Our idea", extra: { file?: File; links?: string[] } = {}) =>
  submitWork(test.db, team.leader, {
    entryId: team.entryId,
    roundId,
    body,
    links: extra.links ?? [],
    file: extra.file ?? null,
    keepFile: true,
  });

async function decide(live: CompetitionView, roundId: string, choices: [Team, "through" | "out" | "winner" | "runner_up"][]) {
  for (const [team, outcome] of choices) {
    await setOutcomes(test.db, owner, { competitionId: live.id, roundId, entryIds: [team.entryId], outcome });
  }
}

const roundOf = async (team: Team, roundId: string) =>
  (await getMyEntry(test.db, team.leader, team.entryId)).rounds.find((round) => round.id === roundId);

describe("submissions", () => {
  it("can be replaced until the deadline, and not after it", async () => {
    const { alpha, round1 } = await startedCompetition();
    expect(await send(alpha, round1.id)).toEqual({ version: 1, receivedAt: times.round1 });
    expect(await send(alpha, round1.id, "A better idea")).toMatchObject({ version: 2 });
    expect((await roundOf(alpha, round1.id))?.submission).toMatchObject({ body: "A better idea", submittedBy: "Alpha One" });
    setClock("2027-03-07T00:00:00.000Z");
    await expect(send(alpha, round1.id, "Too late")).rejects.toThrow(/deadline has passed/);
  });

  it("are refused before the round, for an incomplete team, for strangers and when empty", async () => {
    const { live, alpha, beta, round1, round2 } = await startedCompetition();
    await expect(send(alpha, round2.id)).rejects.toThrow(/not started/);
    await expect(send({ ...beta, entryId: alpha.entryId }, round1.id)).rejects.toMatchObject({ code: "not_found" });
    await expect(send(alpha, round1.id, "")).rejects.toMatchObject({ code: "invalid" });
    setClock(times.open);
    const loner = await addUser(test.db, "Lone Wolf");
    const { entryId } = await enter(test.db, loner, live.slug);
    setClock(times.round1);
    await expect(send({ entryId, leader: loner }, round1.id)).rejects.toThrow(/more members/);
  });

  it("take real files only, and keep the file when only the text changes", async () => {
    const { alpha, round1 } = await startedCompetition();
    const pdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])], "deck.pdf");
    const fake = new File(["<script>alert(1)</script>"], "deck.pdf");
    await expect(send(alpha, round1.id, "", { file: fake })).rejects.toThrow(/not a real/);
    await expect(send(alpha, round1.id, "", { file: new File(["x"], "run.exe") })).rejects.toMatchObject({ code: "invalid" });
    await send(alpha, round1.id, "", { file: pdf });
    await send(alpha, round1.id, "With notes");
    expect((await roundOf(alpha, round1.id))?.submission).toMatchObject({ body: "With notes", file: { name: "deck.pdf" } });
  });

  it("stop when the competition is cancelled", async () => {
    const { live, alpha, round1 } = await startedCompetition();
    await cancelCompetition(test.db, owner, live.id, "Called off.");
    await expect(send(alpha, round1.id)).rejects.toThrow(/not running/);
  });

  it("protect their round from being removed or moved", async () => {
    const { live, alpha, round1 } = await startedCompetition();
    await send(alpha, round1.id);
    await expect(saveCompetition(test.db, owner, live.id, { draft: fullDraft, rounds: live.rounds.slice(1) })).rejects.toMatchObject({
      code: "conflict",
    });
  });
});

describe("results", () => {
  it("stay hidden until published, then decide who reaches the next round", async () => {
    const { live, alpha, beta, round1, round2 } = await startedCompetition();
    await send(alpha, round1.id);
    setClock(times.afterRound1);
    const publishRound1 = (reason = "") => publishResults(test.db, owner, { competitionId: live.id, roundId: round1.id, reason });

    await decide(live, round1.id, [[alpha, "through"]]);
    await expect(publishRound1()).rejects.toThrow(/1 entry still needs/);
    await decide(live, round1.id, [[beta, "out"]]);
    expect((await roundOf(alpha, round1.id))?.result).toBeNull();

    expect(await publishRound1()).toEqual({ version: 1, notified: 4 });
    expect((await roundOf(alpha, round1.id))?.result?.outcome).toBe("through");
    expect((await roundOf(beta, round1.id))?.result?.outcome).toBe("out");
    setClock(times.round2);
    await send(alpha, round2.id, "Final build");
    await expect(send(beta, round2.id)).rejects.toThrow(/did not go through/);
    const desk = await getRoundDesk(test.db, owner, live.id, round2.id);
    expect(desk.entries.map((entry) => entry.name)).toEqual(["Alpha"]);
  });

  it("can be corrected with a reason, keeping the earlier version", async () => {
    const { live, alpha, beta, round1 } = await startedCompetition();
    setClock(times.afterRound1);
    const publishRound1 = (reason: string) => publishResults(test.db, owner, { competitionId: live.id, roundId: round1.id, reason });
    await decide(live, round1.id, [[alpha, "through"], [beta, "out"]]);
    await publishRound1("");
    await decide(live, round1.id, [[beta, "through"]]);
    expect((await roundOf(beta, round1.id))?.result?.outcome).toBe("out");
    await expect(publishRound1("")).rejects.toThrow(/why the results changed/);
    await publishRound1("A score was added up wrongly.");
    expect((await roundOf(beta, round1.id))?.result).toMatchObject({ outcome: "through", correctionReason: "A score was added up wrongly." });
    const versions = await test.db.select().from(resultVersions).where(eq(resultVersions.roundId, round1.id));
    expect(versions).toHaveLength(2);
    expect(versions.find((row) => row.version === 1)?.outcomes).toContain('"out"');
  });

  it("cannot be published before the round ends or out of order", async () => {
    const { live, alpha, beta, round1, round2 } = await startedCompetition();
    await decide(live, round1.id, [[alpha, "through"], [beta, "through"]]);
    await expect(publishResults(test.db, owner, { competitionId: live.id, roundId: round1.id, reason: "" })).rejects.toThrow(/round ends/);
    setClock(times.afterRound2);
    await decide(live, round2.id, [[alpha, "winner"], [beta, "runner_up"]]);
    await expect(publishResults(test.db, owner, { competitionId: live.id, roundId: round2.id, reason: "" })).rejects.toThrow(/Idea first/);
    await expect(
      setOutcomes(test.db, owner, { competitionId: live.id, roundId: round1.id, entryIds: [alpha.entryId], outcome: "winner" }),
    ).rejects.toMatchObject({ code: "invalid" });
  });

  it("name the winners publicly and cannot be undone by later changes", async () => {
    const { live, alpha, beta, round1, round2 } = await startedCompetition();
    const publishRound = (roundId: string, reason = "") => publishResults(test.db, owner, { competitionId: live.id, roundId, reason });
    const save = (changes: Partial<typeof fullDraft>, rounds: RoundInput[] = live.rounds) =>
      saveCompetition(test.db, owner, live.id, { draft: { ...fullDraft, ...changes }, rounds });
    setClock(times.afterRound1);
    await decide(live, round1.id, [[alpha, "through"], [beta, "through"]]);
    await publishRound(round1.id);
    expect((await listEntriesForOrganiser(test.db, owner, live.id))[0]?.latestResult).toEqual({ round: "Idea", outcome: "through" });
    await expect(save({ registrationClosesAt: "2027-03-07T20:00:00.000Z" }, live.rounds)).rejects.toMatchObject({
      fields: { registrationClosesAt: expect.stringMatching(/cannot open again/) },
    });
    await expect(save({}, [{ ...round1, endsAt: "2027-03-07T18:00:00.000Z" }, round2])).rejects.toMatchObject({
      fields: { "rounds.0.endsAt": expect.stringMatching(/results are published/) },
    });

    setClock(times.afterRound2);
    await decide(live, round2.id, [[alpha, "runner_up"], [beta, "winner"]]);
    expect((await getPublicCompetition(test.db, live.slug)).winners).toEqual([]);
    await publishRound(round2.id);
    expect((await getPublicCompetition(test.db, live.slug)).winners).toMatchObject([
      { name: "Beta", outcome: "winner" },
      { name: "Alpha", outcome: "runner_up" },
    ]);
    await decide(live, round1.id, [[beta, "out"]]);
    await expect(publishRound(round1.id, "Second thoughts")).rejects.toThrow(/Final are already published/);
    const extra = { ...round2, id: undefined, title: "Bonus", startsAt: "2027-03-09T14:00:00.000Z", endsAt: "2027-03-09T18:00:00.000Z" };
    await expect(save({}, [...live.rounds, extra])).rejects.toMatchObject({ fields: { rounds: expect.any(String) } });
  });

  it("ask again when a round added later makes an old choice wrong", async () => {
    const { live, alpha, beta, round2 } = await startedCompetition();
    await decide(live, round2.id, [[alpha, "winner"], [beta, "out"]]);
    const extra = { ...round2, id: undefined, title: "Bonus", startsAt: "2027-03-09T14:00:00.000Z", endsAt: "2027-03-09T18:00:00.000Z" };
    await saveCompetition(test.db, owner, live.id, { draft: fullDraft, rounds: [...live.rounds, extra] });
    const desk = await getRoundDesk(test.db, owner, live.id, round2.id);
    expect(Object.fromEntries(desk.entries.map((entry) => [entry.name, entry.outcome]))).toEqual({ Alpha: null, Beta: "out" });
  });

  it("send one email each when two people press publish together", async () => {
    const { live, alpha, beta, round1 } = await startedCompetition();
    setClock(times.afterRound1);
    await decide(live, round1.id, [[alpha, "through"], [beta, "out"]]);
    const attempt = () => publishResults(test.db, owner, { competitionId: live.id, roundId: round1.id, reason: "" });
    const results = await Promise.allSettled([attempt(), attempt()]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const sent = await test.db.select().from(emailMessages).where(eq(emailMessages.recipient, alpha.leader.email));
    expect(sent.filter((row) => row.template === "results_published")).toHaveLength(1);
  });
});
