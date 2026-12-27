import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/learn/live/")({
  head: () => ({ meta: [{ title: "Live Classes | IQmath Technologies" }] }),
  component: () => (
    <KindListing
      title="Live Classes"
      description="Open a live session to see the image, details, duration, pricing, author and structure. Ask the consultant for information or registration."
      kind="live-course"
      statuses={["open", "upcoming", "live", "ended"]}
    />
  ),
});
