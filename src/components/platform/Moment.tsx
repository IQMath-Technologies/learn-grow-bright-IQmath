import { useSyncExternalStore } from "react";

import { DEFAULT_ZONE, formatDay, formatMoment } from "@/lib/platform/moments";

const never = () => () => undefined;

/** The visitor's time zone. The server draws with the default, then the browser corrects it. */
export function useTimeZone() {
  return useSyncExternalStore(
    never,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => DEFAULT_ZONE,
  );
}

/** A date and time in the visitor's time zone, with the zone named. */
export function Moment({ at, dayOnly = false }: { at: string; dayOnly?: boolean }) {
  const zone = useTimeZone();
  return <time dateTime={at}>{dayOnly ? formatDay(at, zone) : formatMoment(at, zone)}</time>;
}
