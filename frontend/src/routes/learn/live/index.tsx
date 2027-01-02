import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/learn/live/")({
  head: () => ({ meta: [{ title: "Live Sessions | IQmath Technologies" }] }),
  component: () => (
    <KindListing
      title="Live Sessions"
      description="Scheduled classes with a teacher."
      kind="live-course"
      statuses={["open", "upcoming", "live", "ended"]}
    />
  ),
});
