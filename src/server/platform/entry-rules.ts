import { siteConfig } from "@/lib/site-config";
import type { ProfileInput } from "@/lib/platform/types";
import type { CompetitionRow } from "@/server/platform/competition-store";
import { competitionPhase } from "@/server/platform/competition-rules";
import { PlatformError } from "@/server/platform/errors";

/** Full years between a YYYY-MM-DD birth date and today, by the calendar in India. */
export function ageOn(dateOfBirth: string, now: Date) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", dateStyle: "short" }).format(now);
  const years = Number(today.slice(0, 4)) - Number(dateOfBirth.slice(0, 4));
  return today.slice(5) < dateOfBirth.slice(5) ? years - 1 : years;
}

function yearRule(min: number | null, max: number | null) {
  if (min !== null && max !== null) return min === max ? `graduating in ${min}` : `graduating between ${min} and ${max}`;
  return min !== null ? `graduating in ${min} or later` : `graduating in ${max} or earlier`;
}

/** The first rule this person does not meet, in words they can act on, or null. */
export function eligibilityProblem(
  competition: Pick<CompetitionRow, "eligibleOccupation" | "minGraduationYear" | "maxGraduationYear">,
  profile: ProfileInput,
  now: Date,
) {
  if (ageOn(profile.dateOfBirth, now) < siteConfig.minimumAge) {
    return `You must be ${siteConfig.minimumAge} or older to enter competitions here.`;
  }
  if (competition.eligibleOccupation === "student" && profile.occupation !== "student") {
    return "This competition is only for students.";
  }
  if (competition.eligibleOccupation === "professional" && profile.occupation !== "professional") {
    return "This competition is only for working professionals.";
  }
  const { minGraduationYear: min, maxGraduationYear: max } = competition;
  if (min === null && max === null) return null;
  const year = profile.graduationYear;
  if (year === null) return `This competition is for people ${yearRule(min, max)}. Add your graduation year.`;
  if ((min !== null && year < min) || (max !== null && year > max)) {
    return `This competition is for people ${yearRule(min, max)}. Your profile says ${year}.`;
  }
  return null;
}

export function registrationProblem(competition: CompetitionRow, now: Date) {
  if (competition.status === "removed") return "This competition was taken down.";
  if (competition.status !== "published" && competition.status !== "cancelled") return "This competition is not open.";
  switch (competitionPhase(competition, now)) {
    case "open":
      return null;
    case "opening_soon":
      return "Registration has not opened yet.";
    case "cancelled":
      return "This competition was cancelled.";
    default:
      return "Registration has closed.";
  }
}

export function assertRegistrationOpen(competition: CompetitionRow) {
  const problem = registrationProblem(competition, new Date());
  if (problem) throw new PlatformError("conflict", problem);
}
