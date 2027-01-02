import type { CatalogItem } from "@/lib/catalog";
import { isEventKind, type EventKind } from "@/lib/event-kinds";
import { seedEventGuides } from "@/lib/event-seeds";

export type FieldRule = "required" | "optional" | "hidden";

export interface EventAgendaItem {
  id: string;
  title: string;
  when: string;
  detail: string;
}

export interface EventPerson {
  id: string;
  name: string;
  designation: string;
  organisation: string;
  photo: string;
  experience: string;
  expertise: string;
  link: string;
}

export interface EventProblem {
  id: string;
  title: string;
  domain: string;
  description: string;
  expected: string;
  constraints: string;
  criteria: string;
  resources: string;
}

export interface EventPrize {
  id: string;
  place: string;
  detail: string;
}

export interface EventJudgeWeight {
  id: string;
  name: string;
  weight: number;
}

export interface EventSponsor {
  id: string;
  name: string;
  category: string;
  detail: string;
}

export interface EventGuide {
  about: string;
  objectives: string;
  learnings: string[];
  takeaways: string[];
  whyAttend: string;
  startTime: string;
  endTime: string;
  venue: string;
  platform: string;
  language: string;
  audience: string;
  maxParticipants: number;
  deadline: string;
  timezone: string;
  agenda: EventAgendaItem[];
  people: EventPerson[];
  eligibility: string;
  qualifications: string;
  knowledge: string;
  prerequisites: string;
  tools: string;
  equipment: string;
  benefits: string[];
  certificate: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  contactWebsite: string;
  rounds: EventAgendaItem[];
  rules: string[];
  prizes: EventPrize[];
  problems: EventProblem[];
  participation: "individual" | "team" | "both";
  minTeam: number;
  maxTeam: number;
  judging: EventJudgeWeight[];
  schedule: EventAgendaItem[];
  sponsors: EventSponsor[];
  submissionDeadline: string;
  collegeRule: string;
  verification: string;
  leaderboardRule: string;
  fieldRules: Record<string, FieldRule>;
}

export const defaultFieldRules: Record<string, FieldRule> = {
  fullName: "required",
  email: "required",
  mobile: "required",
  gender: "hidden",
  dateOfBirth: "hidden",
  college: "required",
  department: "optional",
  qualification: "optional",
  yearOrRole: "required",
  location: "optional",
  linkedin: "hidden",
  whyAttend: "required",
  skillLevel: "required",
  experience: "optional",
  expectations: "optional",
  diet: "optional",
  accessibility: "optional",
  heardFrom: "optional",
  collegeEmail: "required",
  collegeId: "required",
  github: "optional",
  skills: "optional",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAgenda(value: unknown): value is EventAgendaItem {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["when"] === "string" &&
    typeof value["detail"] === "string"
  );
}

function isPerson(value: unknown): value is EventPerson {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["designation"] === "string" &&
    typeof value["organisation"] === "string" &&
    typeof value["photo"] === "string" &&
    typeof value["experience"] === "string" &&
    typeof value["expertise"] === "string" &&
    typeof value["link"] === "string"
  );
}

function isProblem(value: unknown): value is EventProblem {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["domain"] === "string" &&
    typeof value["description"] === "string" &&
    typeof value["expected"] === "string" &&
    typeof value["constraints"] === "string" &&
    typeof value["criteria"] === "string" &&
    typeof value["resources"] === "string"
  );
}

function isPrize(value: unknown): value is EventPrize {
  return isRecord(value) && typeof value["id"] === "string" && typeof value["place"] === "string" && typeof value["detail"] === "string";
}

function isWeight(value: unknown): value is EventJudgeWeight {
  return isRecord(value) && typeof value["id"] === "string" && typeof value["name"] === "string" && typeof value["weight"] === "number";
}

function isSponsor(value: unknown): value is EventSponsor {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["category"] === "string" &&
    typeof value["detail"] === "string"
  );
}

function isFieldRule(value: unknown): value is FieldRule {
  return value === "required" || value === "optional" || value === "hidden";
}

export function isEventGuide(value: unknown): value is EventGuide {
  if (!isRecord(value)) return false;
  const rules = value["fieldRules"];
  return (
    typeof value["about"] === "string" &&
    typeof value["objectives"] === "string" &&
    Array.isArray(value["learnings"]) &&
    Array.isArray(value["agenda"]) &&
    value["agenda"].every(isAgenda) &&
    Array.isArray(value["people"]) &&
    value["people"].every(isPerson) &&
    Array.isArray(value["rounds"]) &&
    value["rounds"].every(isAgenda) &&
    Array.isArray(value["problems"]) &&
    value["problems"].every(isProblem) &&
    Array.isArray(value["prizes"]) &&
    value["prizes"].every(isPrize) &&
    Array.isArray(value["judging"]) &&
    value["judging"].every(isWeight) &&
    Array.isArray(value["schedule"]) &&
    value["schedule"].every(isAgenda) &&
    Array.isArray(value["sponsors"]) &&
    value["sponsors"].every(isSponsor) &&
    isRecord(rules) &&
    Object.values(rules).every(isFieldRule)
  );
}

export function readEventGuides(value: unknown): Record<string, EventGuide> {
  if (!isRecord(value)) return {};
  const next: Record<string, EventGuide> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isEventGuide(entry)) next[key] = entry;
  }
  return next;
}

export function emptyEventGuide(item: CatalogItem): EventGuide {
  return {
    about: item.description,
    objectives: item.summary,
    learnings: item.whatYouGet,
    takeaways: item.whatYouGet,
    whyAttend: item.summary,
    startTime: "10:00 IST",
    endTime: "12:00 IST",
    venue: item.mode === "online" ? "Online" : "Venue to be announced",
    platform: item.mode === "offline" ? "On campus" : "IQmath live room",
    language: item.language,
    audience: item.eligibility,
    maxParticipants: item.seatsLeft ?? 100,
    deadline: item.endsOn ?? item.startsOn ?? "",
    timezone: "Asia/Kolkata",
    agenda: [],
    people: [
      {
        id: `${item.slug}-lead`,
        name: item.organiser,
        designation: "Organiser",
        organisation: "IQmath Technologies",
        photo: "/topics/ananya-shah.jpg",
        experience: "",
        expertise: item.category,
        link: "",
      },
    ],
    eligibility: item.eligibility,
    qualifications: "Open to the audience listed on this event.",
    knowledge: "No specialist background is required unless the listing says so.",
    prerequisites: "A working email address and a device that can join the session.",
    tools: "A laptop or phone with a stable internet connection.",
    equipment: item.mode === "online" ? "Laptop or phone with audio." : "Laptop and college ID.",
    benefits: item.whatYouGet,
    certificate: item.whatYouGet.some((entry) => entry.toLowerCase().includes("certificate"))
      ? "Certificate after attendance or published results."
      : "Certificate details will be confirmed by the organiser.",
    contactName: item.organiser,
    contactEmail: "events@iqmath.test",
    contactPhone: "9000000000",
    contactWebsite: "https://iqmath.test",
    rounds: [],
    rules: ["Register before the deadline.", "Follow the event rules shared on this page."],
    prizes: item.prize ? [{ id: `${item.slug}-prize`, place: "Recognition", detail: item.prize }] : [],
    problems: [],
    participation: item.teamSize && item.teamSize !== "Individual" ? "team" : "individual",
    minTeam: item.teamSize && item.teamSize.includes("-") ? Number(item.teamSize.split("-")[0]) || 1 : 1,
    maxTeam: item.teamSize && item.teamSize.includes("-") ? Number(item.teamSize.split("-")[1]) || 1 : 1,
    judging: [],
    schedule: [],
    sponsors: [],
    submissionDeadline: item.endsOn ?? "",
    collegeRule: item.eligibility,
    verification: "College email verification is required for campus challenges.",
    leaderboardRule: "Campus rank is published after the league closes.",
    fieldRules: { ...defaultFieldRules },
  };
}

export function eventGuideFor(slug: string, item: CatalogItem, saved: Record<string, EventGuide>) {
  return saved[slug] ?? seedEventGuides[slug] ?? emptyEventGuide(item);
}

export function judgingTotal(guide: EventGuide) {
  return guide.judging.reduce((sum, entry) => sum + entry.weight, 0);
}

export function eventKindOf(item: CatalogItem): EventKind | null {
  return isEventKind(item.kind) ? item.kind : null;
}
