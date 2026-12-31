export function loginPath(next: string) {
  const safe = safeNextPath(next);
  if (!safe) return "/login";
  return `/login?next=${encodeURIComponent(safe)}`;
}

export function withSearch(pathname: string, searchStr: string | undefined) {
  if (!searchStr || searchStr === "?") return pathname;
  return `${pathname}${searchStr.startsWith("?") ? searchStr : `?${searchStr}`}`;
}

export function safeNextPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  if (value === "/login" || value.startsWith("/login?") || value.startsWith("/login/")) return null;
  if (value === "/signup" || value.startsWith("/signup?") || value.startsWith("/signup/")) return null;
  return value;
}

export function readNextFromSearch(searchStr: string | undefined) {
  const raw = searchStr ?? "";
  const query = raw.startsWith("?") ? raw.slice(1) : raw;
  return safeNextPath(new URLSearchParams(query).get("next"));
}

export function isAuthPath(pathname: string) {
  return pathname === "/login" || pathname === "/signup";
}

export function parseAuthSearch(search: Record<string, unknown>) {
  const next = typeof search["next"] === "string" ? safeNextPath(search["next"]) : null;
  return next ? { next } : {};
}

const reasons = [
  { path: /^\/competitions\/[^/]+\/register/, purpose: "to register for the competition" },
  { path: /^\/invite\//, purpose: "to join the team" },
  { path: /^\/mentor\/apply/, purpose: "to send your application" },
  { path: /\/resources\/resume/, purpose: "to save your resume" },
  { path: /^\/organise/, purpose: "to host a competition" },
  { path: /\/register(\?|$)/, purpose: "to register" },
];

/** Why this page is in the way, for someone who was on their way somewhere else. */
export function authReason(next: string | null, signingUp: boolean) {
  const purpose = reasons.find((reason) => next && reason.path.test(next))?.purpose;
  if (signingUp) {
    return purpose ? `You need a free account ${purpose}. We bring you straight back.` : "One account to enter competitions and to host your own.";
  }
  if (purpose) return `Log in ${purpose}. We bring you straight back.`;
  return next ? "Log in to continue. We bring you straight back." : "Use the email and password you signed up with.";
}
