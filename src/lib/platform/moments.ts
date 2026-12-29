/** Used while a page is drawn on the server, before the visitor's own time zone is known. */
export const DEFAULT_ZONE = "Asia/Kolkata";

export function formatMoment(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(iso));
}

export function formatDay(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", { timeZone, day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

const pad = (value: number) => String(value).padStart(2, "0");

/** ISO text to the value of a `datetime-local` input, in this browser's time zone. */
export function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromLocalInput(value: string) {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
}

export function teamSizeLabel(min: number, max: number) {
  if (max === 1) return "Individual";
  if (min === max) return `Teams of ${max}`;
  return min === 1 ? `Alone or in a team of up to ${max}` : `Teams of ${min} to ${max}`;
}
