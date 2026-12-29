import {
  competitionDraftSchema,
  type CompetitionDraft,
  type CompetitionPhase,
  type CompetitionStatus,
  type FieldErrors,
  type RoundInput,
} from "@/lib/platform/types";

// Rules that need no database, so they are easy to read and test. Times compare as Date values
// against the server's clock, never the visitor's.

type Moment = string | null;

function time(value: Moment) {
  return value === null ? null : new Date(value).getTime();
}

function isBefore(left: Moment, right: Moment) {
  const a = time(left);
  const b = time(right);
  return a !== null && b !== null && a < b;
}

/** Problems that make even a draft wrong, such as dates in the wrong order. */
export function draftProblems(draft: CompetitionDraft, rounds: readonly RoundInput[]): FieldErrors {
  const fields: FieldErrors = {};
  if (draft.registrationOpensAt && draft.registrationClosesAt && !isBefore(draft.registrationOpensAt, draft.registrationClosesAt)) {
    fields["registrationClosesAt"] = "Registration must close after it opens.";
  }
  if (draft.startsAt && draft.endsAt && !isBefore(draft.startsAt, draft.endsAt)) {
    fields["endsAt"] = "The competition must end after it starts.";
  }
  if (isBefore(draft.endsAt, draft.registrationClosesAt)) {
    fields["registrationClosesAt"] = "Registration must close before the competition ends.";
  }
  if (draft.maxTeamSize < draft.minTeamSize) {
    fields["maxTeamSize"] = "The largest team cannot be smaller than the smallest.";
  }
  if (draft.minGraduationYear !== null && draft.maxGraduationYear !== null && draft.maxGraduationYear < draft.minGraduationYear) {
    fields["maxGraduationYear"] = "The last year cannot be before the first.";
  }
  return { ...roundProblems(draft, rounds), ...fields };
}

export function roundProblems(
  draft: Pick<CompetitionDraft, "registrationClosesAt" | "startsAt" | "endsAt">,
  rounds: readonly RoundInput[],
): FieldErrors {
  const fields: FieldErrors = {};
  let previousEnd: Moment = null;
  for (const [index, round] of rounds.entries()) {
    const key = `rounds.${index}`;
    if (round.startsAt && round.endsAt && !isBefore(round.startsAt, round.endsAt)) {
      fields[`${key}.endsAt`] = "The round must end after it starts.";
    } else if (isBefore(draft.endsAt, round.endsAt)) {
      fields[`${key}.endsAt`] = "The round must end by the end of the competition.";
    } else if (index === 0 && draft.registrationClosesAt && round.endsAt && !isBefore(draft.registrationClosesAt, round.endsAt)) {
      fields[`${key}.endsAt`] = "The first round must end after registration closes, or late entries could not take part.";
    }
    if (isBefore(round.startsAt, previousEnd)) {
      fields[`${key}.startsAt`] = "This round starts before the previous one ends.";
    } else if (isBefore(round.startsAt, draft.startsAt)) {
      fields[`${key}.startsAt`] = "The round cannot start before the competition.";
    }
    previousEnd = round.endsAt ?? previousEnd;
  }
  return fields;
}

/** Changes that would undo results people have already been told. `decided` holds the ids of rounds with published results. */
export function settledProblems(
  before: readonly RoundInput[],
  after: { draft: Pick<CompetitionDraft, "registrationClosesAt">; rounds: readonly RoundInput[] },
  decided: ReadonlySet<string>,
  now: Date,
): FieldErrors {
  const fields: FieldErrors = {};
  if (decided.size === 0) return fields;
  if (after.draft.registrationClosesAt && new Date(after.draft.registrationClosesAt) > now) {
    fields["registrationClosesAt"] = "Results are published, so registration cannot open again.";
  }
  for (const [index, round] of after.rounds.entries()) {
    const old = before.find((item) => item.id === round.id);
    if (!old?.id || !decided.has(old.id)) continue;
    if (old.startsAt !== round.startsAt) fields[`rounds.${index}.startsAt`] = "Its results are published, so its dates are fixed.";
    if (old.endsAt !== round.endsAt) fields[`rounds.${index}.endsAt`] = "Its results are published, so its dates are fixed.";
  }
  const last = before.at(-1)?.id;
  if (last && decided.has(last) && after.rounds.length > before.length) {
    fields["rounds"] = "The final results are published, so no more rounds can be added.";
  }
  return fields;
}

/** Everything still missing before the listing can be sent for review. */
export function reviewProblems(draft: CompetitionDraft, rounds: readonly RoundInput[], now: Date): FieldErrors {
  const fields: FieldErrors = {};
  const required: [keyof CompetitionDraft, string][] = [
    ["summary", "Write a one-line summary."],
    ["description", "Describe the competition."],
    ["registrationOpensAt", "Choose when registration opens."],
    ["registrationClosesAt", "Choose when registration closes."],
    ["startsAt", "Choose when the competition starts."],
    ["endsAt", "Choose when the competition ends."],
    ["contactName", "Name a contact person."],
    ["contactEmail", "Add a contact email."],
  ];
  for (const [key, message] of required) {
    if (!draft[key]) fields[key] = message;
  }
  if (draft.mode !== "online" && !draft.venue) fields["venue"] = "Add the venue.";
  if (draft.registrationClosesAt && new Date(draft.registrationClosesAt) <= now) {
    fields["registrationClosesAt"] = "This date has passed.";
  }
  if (rounds.length === 0) fields["rounds"] = "Add at least one round.";
  for (const [index, round] of rounds.entries()) {
    if (!round.startsAt) fields[`rounds.${index}.startsAt`] = "Choose when the round starts.";
    if (!round.endsAt) fields[`rounds.${index}.endsAt`] = "Choose when the round ends.";
  }
  return { ...fields, ...draftProblems(draft, rounds) };
}

export function competitionPhase(
  competition: {
    status: string;
    registrationOpensAt: Date | null;
    registrationClosesAt: Date | null;
    endsAt: Date | null;
  },
  now: Date,
): CompetitionPhase {
  if (competition.status === "cancelled") return "cancelled";
  if (competition.endsAt && competition.endsAt <= now) return "ended";
  if (competition.registrationClosesAt && competition.registrationClosesAt <= now) return "closed";
  if (!competition.registrationOpensAt || competition.registrationOpensAt > now) return "opening_soon";
  return "open";
}

export function competitionStatus(value: string): CompetitionStatus {
  switch (value) {
    case "in_review":
    case "published":
    case "cancelled":
    case "removed":
      return value;
    default:
      return "draft";
  }
}

const noticeFields: [keyof CompetitionDraft, string][] = [
  ["registrationOpensAt", "registration dates"],
  ["registrationClosesAt", "registration dates"],
  ["startsAt", "competition dates"],
  ["endsAt", "competition dates"],
  ["mode", "venue"],
  ["venue", "venue"],
  ["eligibleOccupation", "eligibility"],
  ["minGraduationYear", "eligibility"],
  ["maxGraduationYear", "eligibility"],
  ["eligibilityNote", "eligibility"],
  ["minTeamSize", "team size"],
  ["maxTeamSize", "team size"],
];

function roundDates(rounds: readonly RoundInput[]) {
  return JSON.stringify(rounds.map((round) => [round.id ?? null, round.startsAt, round.endsAt]));
}

/** Changes that everyone who registered must hear about. */
export function changesToAnnounce(
  before: { draft: CompetitionDraft; rounds: readonly RoundInput[] },
  after: { draft: CompetitionDraft; rounds: readonly RoundInput[] },
) {
  const changes = new Set<string>();
  for (const [key, label] of noticeFields) {
    if (before.draft[key] !== after.draft[key]) changes.add(label);
  }
  if (JSON.stringify(before.draft.prizes) !== JSON.stringify(after.draft.prizes)) changes.add("prizes");
  if (roundDates(before.rounds) !== roundDates(after.rounds)) changes.add("rounds");
  return [...changes];
}

export const emptyDraft: Omit<CompetitionDraft, "title" | "kind"> = {
  summary: "",
  description: "",
  rules: "",
  mode: "online",
  venue: "",
  registrationOpensAt: null,
  registrationClosesAt: null,
  startsAt: null,
  endsAt: null,
  eligibleOccupation: "anyone",
  minGraduationYear: null,
  maxGraduationYear: null,
  eligibilityNote: "",
  minTeamSize: 1,
  maxTeamSize: 1,
  prizes: [],
  contactName: "",
  contactEmail: "",
  contactPhone: "",
};

const iso = (value: Moment) => (value === null ? null : new Date(value).toISOString());

/** Turns dates into one spelling, so the same moment never looks like a change. */
export function normaliseDraft(input: CompetitionDraft): CompetitionDraft {
  const draft = competitionDraftSchema.parse(input);
  return {
    ...draft,
    registrationOpensAt: iso(draft.registrationOpensAt),
    registrationClosesAt: iso(draft.registrationClosesAt),
    startsAt: iso(draft.startsAt),
    endsAt: iso(draft.endsAt),
  };
}
