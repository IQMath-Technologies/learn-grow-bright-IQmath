import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/compete/competitions/")({
  head: () => ({ meta: [{ title: "Competitions | IQmath Technologies" }] }),
  component: () => (
    <KindListing
      title="Competitions"
      description="Open challenges you can enter."
      kind="competition"
      statuses={["open", "upcoming", "ended"]}
    />
  ),
});
