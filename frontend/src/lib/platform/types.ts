import { z } from "zod";

// Shapes and labels shared by the server and the pages. Nothing here may import server code.

export const occupations = ["student", "professional"] as const;
export type Occupation = (typeof occupations)[number];

export const organisationTypes = ["college", "company", "community", "other"] as const;
export type OrganisationType = (typeof organisationTypes)[number];
export const organisationTypeLabels: Record<OrganisationType, string> = {
  college: "College or university",
  company: "Company",
  community: "Club or community",
  other: "Other",
};

export type OrganisationStatus = "pending" | "verified" | "rejected";
export const organisationStatusLabels: Record<OrganisationStatus, string> = {
  pending: "Waiting for verification",
  verified: "Verified",
  rejected: "Not verified",
};

export const competitionKinds = ["hackathon", "coding", "case", "quiz", "design", "other"] as const;
export type CompetitionKind = (typeof competitionKinds)[number];
export const competitionKindLabels: Record<CompetitionKind, string> = {
  hackathon: "Hackathon",
  coding: "Coding contest",
  case: "Case competition",
  quiz: "Quiz",
  design: "Design contest",
  other: "Competition",
};

export const competitionModes = ["online", "offline", "hybrid"] as const;
export type CompetitionMode = (typeof competitionModes)[number];
export const competitionModeLabels: Record<CompetitionMode, string> = {
  online: "Online",
  offline: "In person",
  hybrid: "Online and in person",
};

export const eligibleOccupations = ["anyone", "student", "professional"] as const;
export type EligibleOccupation = (typeof eligibleOccupations)[number];

export type CompetitionStatus = "draft" | "in_review" | "published" | "cancelled" | "removed";
export const competitionStatusLabels: Record<CompetitionStatus, string> = {
  draft: "Draft",
  in_review: "In review",
  published: "Published",
  cancelled: "Cancelled",
  removed: "Taken down",
};

/** What a visitor can do right now, worked out from the dates and the server's clock. */
export type CompetitionPhase = "opening_soon" | "open" | "closed" | "ended" | "cancelled";
export const competitionPhaseLabels: Record<CompetitionPhase, string> = {
  opening_soon: "Opening soon",
  open: "Registration open",
  closed: "Registration closed",
  ended: "Ended",
  cancelled: "Cancelled",
};

export const roundKinds = ["submission", "external"] as const;
export type RoundKind = (typeof roundKinds)[number];
export const roundKindLabels: Record<RoundKind, string> = {
  submission: "Submission on this platform",
  external: "Held somewhere else",
};

export const outcomes = ["through", "out", "winner", "runner_up"] as const;
export type Outcome = (typeof outcomes)[number];
export const outcomeLabels: Record<Outcome, string> = {
  through: "Through to the next round",
  out: "Not selected",
  winner: "Winner",
  runner_up: "Runner-up",
};

const text = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`);
const requiredText = (max: number, message: string) => text(max).min(1, message);
const isoMoment = z.iso.datetime({ offset: true, message: "Enter a valid date and time." }).nullable();
const webLink = text(512).refine((value) => value === "" || isWebLink(value), {
  message: "Enter a full link that starts with https://",
});
const thisYear = () => new Date().getFullYear();
const graduationYear = z
  .number()
  .int()
  .min(1950, "Enter a valid year.")
  .refine((year) => year <= thisYear() + 10, { message: "Enter a valid year." });

export function isWebLink(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export const profileSchema = z
  .object({
    name: requiredText(191, "Enter your full name."),
    occupation: z.enum(occupations, { message: "Choose student or working professional." }),
    institution: requiredText(255, "Enter your college or employer."),
    course: text(255),
    graduationYear: graduationYear.nullable(),
    dateOfBirth: z
      .string()
      .refine(isCalendarDate, { message: "Enter your date of birth." })
      .refine((value) => value >= "1900-01-01" && value <= new Date().toISOString().slice(0, 10), {
        message: "Enter a real date of birth.",
      }),
  })
  .superRefine((value, context) => {
    if (value.occupation !== "student") return;
    if (!value.course) context.addIssue({ code: "custom", path: ["course"], message: "Enter your course." });
    if (value.graduationYear === null) {
      context.addIssue({ code: "custom", path: ["graduationYear"], message: "Enter your graduation year." });
    }
  });
export type ProfileInput = z.infer<typeof profileSchema>;

export interface ProfileView {
  name: string;
  email: string;
  occupation: Occupation | null;
  institution: string;
  course: string;
  graduationYear: number | null;
  dateOfBirth: string;
  deletionRequested: boolean;
}

export const organisationSchema = z.object({
  name: requiredText(191, "Enter the organisation's name."),
  type: z.enum(organisationTypes),
  website: webLink,
  description: text(2000),
});
export type OrganisationInput = z.infer<typeof organisationSchema>;

export interface OrganisationView extends OrganisationInput {
  id: string;
  status: OrganisationStatus;
  statusReason: string | null;
}

export const prizeSchema = z.object({
  place: requiredText(100, "Name the prize."),
  detail: text(300),
});
export type Prize = z.infer<typeof prizeSchema>;

/** A draft may be incomplete, so most fields accept an empty value here. */
export const competitionDraftSchema = z.object({
  title: requiredText(191, "Give the competition a title."),
  kind: z.enum(competitionKinds),
  summary: text(300),
  description: text(20_000),
  rules: text(10_000),
  mode: z.enum(competitionModes),
  venue: text(255),
  registrationOpensAt: isoMoment,
  registrationClosesAt: isoMoment,
  startsAt: isoMoment,
  endsAt: isoMoment,
  eligibleOccupation: z.enum(eligibleOccupations),
  minGraduationYear: graduationYear.nullable(),
  maxGraduationYear: graduationYear.nullable(),
  eligibilityNote: text(1000),
  minTeamSize: z.number().int().min(1, "At least 1.").max(20, "At most 20."),
  maxTeamSize: z.number().int().min(1, "At least 1.").max(20, "At most 20."),
  prizes: z.array(prizeSchema).max(20, "Add at most 20 prizes."),
  contactName: text(191),
  contactEmail: text(255).refine((value) => value === "" || z.email().safeParse(value).success, {
    message: "Enter a valid email address.",
  }),
  contactPhone: text(32),
});
export type CompetitionDraft = z.infer<typeof competitionDraftSchema>;

export const roundSchema = z.object({
  /** Missing for a round that has not been saved yet. */
  id: z.string().max(36).optional(),
  title: requiredText(191, "Name the round."),
  kind: z.enum(roundKinds),
  instructions: text(5000),
  externalUrl: webLink,
  startsAt: isoMoment,
  endsAt: isoMoment,
});
export type RoundInput = z.infer<typeof roundSchema>;
export const roundListSchema = z.array(roundSchema).max(15, "Add at most 15 rounds.");

export interface RoundView extends Omit<RoundInput, "id"> {
  id: string;
  position: number;
}

export interface CompetitionView extends CompetitionDraft {
  id: string;
  slug: string;
  bannerUrl: string | null;
  organisationId: string;
  organisationName: string;
  organisationWebsite: string;
  status: CompetitionStatus;
  statusReason: string | null;
  phase: CompetitionPhase;
  rounds: RoundView[];
}

export interface PublicWinner {
  id: string;
  name: string;
  outcome: "winner" | "runner_up";
}

export interface PublicCompetitionView extends CompetitionView {
  /** People, not teams. */
  registeredCount: number;
  winners: PublicWinner[];
}

export interface CompetitionCard {
  slug: string;
  title: string;
  kind: CompetitionKind;
  summary: string;
  mode: CompetitionMode;
  organisationName: string;
  bannerUrl: string | null;
  registrationClosesAt: string | null;
  startsAt: string | null;
  minTeamSize: number;
  maxTeamSize: number;
  phase: CompetitionPhase;
}

/** Problems keyed by field, such as `title` or `rounds.1.endsAt`. */
export type FieldErrors = Record<string, string>;

export const registrationSchema = z.object({
  slug: z.string().min(1).max(191),
  teamName: text(100),
  agreed: z.literal(true, { message: "Agree to share these details to continue." }),
  profile: profileSchema,
});
export type RegistrationInput = z.infer<typeof registrationSchema>;

export interface TeamMemberView {
  userId: string;
  name: string;
  isLeader: boolean;
  isYou: boolean;
}

export interface TeamInviteView {
  id: string;
  email: string | null;
  url: string;
  status: "pending" | "declined";
}

export interface RoundProgress extends RoundView {
  /** Whether this entry may still take part, given the published results of earlier rounds. */
  canTakePart: boolean;
  /** Where the round stands by the server's clock when the page was loaded. */
  timing: "before" | "open" | "after";
  submission: SubmissionView | null;
  result: { outcome: Outcome; publishedAt: string; correctionReason: string | null } | null;
}

export interface EntryView {
  id: string;
  teamName: string | null;
  confirmed: boolean;
  membersNeeded: number;
  isLeader: boolean;
  canChangeTeam: boolean;
  members: TeamMemberView[];
  invites: TeamInviteView[];
  competition: Pick<
    CompetitionView,
    "slug" | "title" | "status" | "statusReason" | "phase" | "registrationClosesAt" | "minTeamSize" | "maxTeamSize"
  >;
  rounds: RoundProgress[];
}

export interface EntrySummary {
  id: string;
  competitionSlug: string;
  competitionTitle: string;
  teamName: string | null;
  confirmed: boolean;
  membersNeeded: number;
  phase: CompetitionPhase;
  /** The next date this person must act by, if any. */
  nextDeadline: { label: string; at: string } | null;
  latestResult: { round: string; outcome: Outcome } | null;
}

export interface InviteView {
  competitionTitle: string;
  competitionSlug: string;
  organisationName: string;
  teamName: string | null;
  invitedBy: string;
  memberCount: number;
  maxTeamSize: number;
  /** Why the invitation cannot be accepted any more, or null when it can. */
  problem: string | null;
}

export const submissionLinksSchema = z
  .array(requiredText(512, "Enter the link.").refine(isWebLink, { message: "Enter a full link that starts with https://" }))
  .max(5, "Add at most 5 links.");

export interface SubmissionView {
  body: string;
  links: string[];
  file: { name: string; url: string; sizeBytes: number } | null;
  submittedBy: string;
  version: number;
  receivedAt: string;
}

export interface OrganiserEntryView {
  id: string;
  teamName: string | null;
  confirmed: boolean;
  registeredAt: string;
  latestResult: { round: string; outcome: Outcome } | null;
  members: {
    userId: string;
    name: string;
    email: string;
    occupation: string;
    institution: string;
    course: string;
    graduationYear: number | null;
    isLeader: boolean;
  }[];
}

export interface RoundDeskView {
  round: RoundView;
  isFinalRound: boolean;
  /** Why results cannot be published yet, or null when they can. */
  publishProblem: string | null;
  publishedVersion: number;
  publishedAt: string | null;
  entries: {
    entryId: string;
    name: string;
    members: string[];
    submission: SubmissionView | null;
    outcome: Outcome | null;
    publishedOutcome: Outcome | null;
  }[];
}

/** Every platform call answers with this, so pages can show a problem beside the right field. */
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: ActionErrorCode; message: string; fields: FieldErrors };

export type ActionErrorCode =
  | "signed_out"
  | "forbidden"
  | "not_found"
  | "invalid"
  | "conflict"
  | "too_many"
  | "unavailable"
  | "failed";
