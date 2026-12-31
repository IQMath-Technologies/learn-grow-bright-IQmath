import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/compete/hackathons/")({
  head: () => ({ meta: [{ title: "Hackathons | IQmath Technologies" }] }),
  component: () => (
    <KindListing
      title="Hackathons"
      description="Build something in a weekend."
      kind="hackathon"
      statuses={["open", "upcoming", "ended"]}
    />
  ),
});
