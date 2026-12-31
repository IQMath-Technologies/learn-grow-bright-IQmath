export type InboxKind = "contact" | "support" | "mentor" | "host" | "career" | "registration" | "consultant";
export type InboxStatus = "new" | "reviewed" | "closed";

export interface InboxItem {
  id: string;
  kind: InboxKind;
  name: string;
  email: string;
  title: string;
  body: string;
  status: InboxStatus;
  at: string;
  listingId?: string;
  listingKind?: string;
  college?: string;
  year?: string;
  team?: string;
  phone?: string;
  note?: string;
}

const INBOX_KEY = "iqmath.inbox";

function isInboxKind(value: unknown): value is InboxKind {
  return (
    value === "contact" ||
    value === "support" ||
    value === "mentor" ||
    value === "host" ||
    value === "career" ||
    value === "registration" ||
    value === "consultant"
  );
}

function isInboxStatus(value: unknown): value is InboxStatus {
  return value === "new" || value === "reviewed" || value === "closed";
}

function optionalString(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

function isInboxItem(value: unknown): value is InboxItem {
  if (typeof value !== "object" || value === null) return false;
  if (
    !("id" in value) ||
    !("kind" in value) ||
    !("name" in value) ||
    !("email" in value) ||
    !("title" in value) ||
    !("body" in value) ||
    !("status" in value) ||
    !("at" in value)
  ) {
    return false;
  }
  if (
    typeof value.id !== "string" ||
    !isInboxKind(value.kind) ||
    typeof value.name !== "string" ||
    typeof value.email !== "string" ||
    typeof value.title !== "string" ||
    typeof value.body !== "string" ||
    !isInboxStatus(value.status) ||
    typeof value.at !== "string"
  ) {
    return false;
  }
  const listingId = "listingId" in value ? optionalString(value.listingId) : undefined;
  const listingKind = "listingKind" in value ? optionalString(value.listingKind) : undefined;
  const college = "college" in value ? optionalString(value.college) : undefined;
  const year = "year" in value ? optionalString(value.year) : undefined;
  const team = "team" in value ? optionalString(value.team) : undefined;
  const phone = "phone" in value ? optionalString(value.phone) : undefined;
  const note = "note" in value ? optionalString(value.note) : undefined;
  if ("listingId" in value && listingId === undefined) return false;
  if ("listingKind" in value && listingKind === undefined) return false;
  if ("college" in value && college === undefined) return false;
  if ("year" in value && year === undefined) return false;
  if ("team" in value && team === undefined) return false;
  if ("phone" in value && phone === undefined) return false;
  if ("note" in value && note === undefined) return false;
  return true;
}

export function readInbox(): InboxItem[] {
  try {
    const raw = localStorage.getItem(INBOX_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isInboxItem) : [];
  } catch {
    return [];
  }
}

export function writeInbox(items: InboxItem[]) {
  localStorage.setItem(INBOX_KEY, JSON.stringify(items));
}

export function addInboxItem(entry: Omit<InboxItem, "id" | "status" | "at">) {
  const next: InboxItem = {
    ...entry,
    id: crypto.randomUUID(),
    status: "new",
    at: new Date().toISOString(),
  };
  writeInbox([next, ...readInbox()]);
  return next;
}

export function addRegistration(entry: {
  listingId: string;
  listingKind: string;
  title: string;
  name: string;
  email: string;
  college?: string;
  year?: string;
  team?: string;
  phone?: string;
  note?: string;
}) {
  const details = [entry.college, entry.year, entry.team, entry.phone, entry.note].filter(
    (value) => typeof value === "string" && value.trim(),
  );
  return addInboxItem({
    kind: "registration",
    name: entry.name,
    email: entry.email,
    title: entry.title,
    body: details.join(" · "),
    listingId: entry.listingId,
    listingKind: entry.listingKind,
    ...(entry.college ? { college: entry.college } : {}),
    ...(entry.year ? { year: entry.year } : {}),
    ...(entry.team ? { team: entry.team } : {}),
    ...(entry.phone ? { phone: entry.phone } : {}),
    ...(entry.note ? { note: entry.note } : {}),
  });
}

export function registrationGroupKey(item: InboxItem) {
  return item.listingId?.trim() || item.title;
}

export function updateInboxStatus(id: string, status: InboxStatus) {
  writeInbox(readInbox().map((item) => (item.id === id ? { ...item, status } : item)));
}

export function deleteInboxItem(id: string) {
  writeInbox(readInbox().filter((item) => item.id !== id));
}
