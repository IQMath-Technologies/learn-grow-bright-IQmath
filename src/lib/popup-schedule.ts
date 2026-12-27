export const POPUP_INTERVAL_MS = 15 * 60 * 1000;

const POPUP_KEY = "iqmath.popup";

export interface PopupHistory {
  shownAt: number;
  wave: number;
}

export function isCourseWatchPath(pathname: string) {
  return (
    /^(\/dashboard\/catalog)?\/learn\/(courses|live)\/[^/]+/.test(pathname) || pathname.startsWith("/share/courses/")
  );
}

export function isPopupPath(pathname: string) {
  if (isCourseWatchPath(pathname)) return false;
  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return false;
  if (pathname.startsWith("/signup") || pathname.startsWith("/onboarding")) return false;
  if (pathname.startsWith("/dashboard")) return false;
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length >= 3) return false;
  return (
    pathname === "/" ||
    pathname.startsWith("/learn") ||
    pathname.startsWith("/practice") ||
    pathname.startsWith("/compete") ||
    pathname.startsWith("/resources") ||
    pathname.startsWith("/explore") ||
    pathname.startsWith("/search")
  );
}

export function nextPopupDelay(history: PopupHistory | null, nowMs: number, firstDelayMs: number) {
  if (!history) return firstDelayMs;
  const remaining = history.shownAt + POPUP_INTERVAL_MS - nowMs;
  return Math.min(POPUP_INTERVAL_MS, Math.max(firstDelayMs, remaining));
}

export function readPopupHistory(): PopupHistory | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(POPUP_KEY) ?? "null");
    if (typeof parsed !== "object" || parsed === null) return null;
    if (!("shownAt" in parsed) || !("wave" in parsed)) return null;
    const { shownAt, wave } = parsed;
    if (typeof shownAt !== "number" || typeof wave !== "number") return null;
    return { shownAt, wave };
  } catch {
    return null;
  }
}

export function writePopupHistory(history: PopupHistory) {
  try {
    localStorage.setItem(POPUP_KEY, JSON.stringify(history));
  } catch {
    // Storage can be blocked; the in-page timer still spaces out popups.
  }
}
