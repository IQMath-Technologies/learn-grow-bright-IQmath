import { useSyncExternalStore } from "react";

import { Moment } from "@/components/platform/Moment";

const never = () => () => undefined;
const DAY = 86_400_000;

/** "5 days left". The server does not know the visitor's clock, so it draws the date and the browser counts. */
export function DaysLeft({ until }: { until: string }) {
  const days = useSyncExternalStore(
    never,
    () => Math.ceil((Date.parse(until) - Date.now()) / DAY),
    () => null,
  );
  if (days === null || days < 1) {
    return (
      <>
        Register by <Moment at={until} dayOnly />
      </>
    );
  }
  return days === 1 ? "Last day" : `${days} days left`;
}
