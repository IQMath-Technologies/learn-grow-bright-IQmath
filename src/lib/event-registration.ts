import type { CatalogItem } from "@/lib/catalog";
import type { EventKind } from "@/lib/event-kinds";

export type EventRegistrationStatus =
  | "Registered"
  | "Pending Approval"
  | "Waitlisted"
  | "Confirmed"
  | "In Progress"
  | "Submission Pending"
  | "Submitted"
  | "Shortlisted"
  | "Winner"
  | "Completed"
  | "Cancelled";

export interface EventRegistration {
  id: string;
  listingId: string;
  slug: string;
  kind: EventKind;
  title: string;
  userId: string;
  name: string;
  email: string;
  status: EventRegistrationStatus;
  answers: Record<string, string>;
  teamId?: string;
  createdAt: string;
}

export interface EventTeamMember {
  email: string;
  name: string;
  status: "leader" | "invited" | "accepted";
}

export interface EventTeam {
  id: string;
  listingId: string;
  name: string;
  leaderEmail: string;
  members: EventTeamMember[];
}

export interface EventSubmission {
  id: string;
  listingId: string;
  teamId: string;
  registrationId: string;
  title: string;
  problemId: string;
  description: string;
  approach: string;
  technologies: string;
  github: string;
  demo: string;
  presentation: string;
  video: string;
  screenshots: string;
  status: "draft" | "submitted";
  updatedAt: string;
}

const REG_KEY = "iqmath.event-registrations";
const TEAM_KEY = "iqmath.event-teams";
const SUB_KEY = "iqmath.event-submissions";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isKind(value: unknown): value is EventKind {
  return value === "workshop" || value === "competition" || value === "hackathon" || value === "campus";
}

function isStatus(value: unknown): value is EventRegistrationStatus {
  return (
    value === "Registered" ||
    value === "Pending Approval" ||
    value === "Waitlisted" ||
    value === "Confirmed" ||
    value === "In Progress" ||
    value === "Submission Pending" ||
    value === "Submitted" ||
    value === "Shortlisted" ||
    value === "Winner" ||
    value === "Completed" ||
    value === "Cancelled"
  );
}

function isRegistration(value: unknown): value is EventRegistration {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["listingId"] === "string" &&
    typeof value["slug"] === "string" &&
    isKind(value["kind"]) &&
    typeof value["title"] === "string" &&
    typeof value["userId"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["email"] === "string" &&
    isStatus(value["status"]) &&
    isRecord(value["answers"]) &&
    typeof value["createdAt"] === "string"
  );
}

function readList<T>(key: string, guard: (value: unknown) => value is T): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(guard) : [];
  } catch {
    return [];
  }
}

export function readEventRegistrations() {
  return readList(REG_KEY, isRegistration);
}

export function writeEventRegistrations(items: EventRegistration[]) {
  localStorage.setItem(REG_KEY, JSON.stringify(items));
}

export function registrationFor(listingId: string, email: string) {
  return readEventRegistrations().find((item) => item.listingId === listingId && item.email === email) ?? null;
}

export function registrationsForUser(email: string) {
  return readEventRegistrations().filter((item) => item.email === email);
}

export function registrationsForListing(listingId: string) {
  return readEventRegistrations().filter((item) => item.listingId === listingId);
}

function prefixFor(kind: EventKind) {
  if (kind === "workshop") return "IQW";
  if (kind === "competition") return "IQC";
  if (kind === "hackathon") return "IQH";
  return "IQL";
}

export function createRegistrationId(kind: EventKind) {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = crypto.randomUUID().slice(0, 6).toUpperCase();
  return `${prefixFor(kind)}-${stamp}-${suffix}`;
}

export function saveRegistration(entry: EventRegistration) {
  const current = readEventRegistrations().filter((item) => item.id !== entry.id);
  writeEventRegistrations([entry, ...current]);
  return entry;
}

export function updateRegistrationStatus(id: string, status: EventRegistrationStatus) {
  writeEventRegistrations(readEventRegistrations().map((item) => (item.id === id ? { ...item, status } : item)));
}

function isMember(value: unknown): value is EventTeamMember {
  return (
    isRecord(value) &&
    typeof value["email"] === "string" &&
    typeof value["name"] === "string" &&
    (value["status"] === "leader" || value["status"] === "invited" || value["status"] === "accepted")
  );
}

function isTeam(value: unknown): value is EventTeam {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["listingId"] === "string" &&
    typeof value["name"] === "string" &&
    typeof value["leaderEmail"] === "string" &&
    Array.isArray(value["members"]) &&
    value["members"].every(isMember)
  );
}

export function readEventTeams() {
  return readList(TEAM_KEY, isTeam);
}

export function writeEventTeams(items: EventTeam[]) {
  localStorage.setItem(TEAM_KEY, JSON.stringify(items));
}

export function teamForUser(listingId: string, email: string) {
  return (
    readEventTeams().find(
      (team) => team.listingId === listingId && team.members.some((member) => member.email === email),
    ) ?? null
  );
}

export function saveTeam(team: EventTeam) {
  writeEventTeams([team, ...readEventTeams().filter((item) => item.id !== team.id)]);
  return team;
}

function isSubmission(value: unknown): value is EventSubmission {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["listingId"] === "string" &&
    typeof value["teamId"] === "string" &&
    typeof value["registrationId"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["problemId"] === "string" &&
    typeof value["description"] === "string" &&
    typeof value["approach"] === "string" &&
    typeof value["technologies"] === "string" &&
    typeof value["github"] === "string" &&
    typeof value["demo"] === "string" &&
    typeof value["presentation"] === "string" &&
    typeof value["video"] === "string" &&
    typeof value["screenshots"] === "string" &&
    (value["status"] === "draft" || value["status"] === "submitted") &&
    typeof value["updatedAt"] === "string"
  );
}

export function readEventSubmissions() {
  return readList(SUB_KEY, isSubmission);
}

export function submissionFor(listingId: string, teamId: string) {
  return readEventSubmissions().find((item) => item.listingId === listingId && item.teamId === teamId) ?? null;
}

export function saveSubmission(entry: EventSubmission) {
  localStorage.setItem(
    SUB_KEY,
    JSON.stringify([entry, ...readEventSubmissions().filter((item) => item.id !== entry.id)]),
  );
  return entry;
}

export function nowMs() {
  return Date.now();
}

export function deadlinePassed(deadline: string, now: number) {
  if (!deadline.trim()) return false;
  const end = Date.parse(`${deadline}T23:59:59+05:30`);
  return Number.isFinite(end) && now > end;
}

export function isEventRegistrationStatus(value: string): value is EventRegistrationStatus {
  return isStatus(value);
}

export function seatsTaken(item: CatalogItem) {
  return registrationsForListing(item.id).filter((entry) => entry.status !== "Cancelled" && entry.status !== "Waitlisted")
    .length;
}

export function nextRegistrationStatus(item: CatalogItem, confirmedCount: number): EventRegistrationStatus {
  const cap = item.seatsLeft;
  if (typeof cap === "number" && confirmedCount >= cap) return "Waitlisted";
  return "Confirmed";
}
