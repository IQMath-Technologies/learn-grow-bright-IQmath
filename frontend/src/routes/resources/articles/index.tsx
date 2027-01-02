import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/resources/articles/")({
  head: () => ({ meta: [{ title: "Insights & Articles | IQmath Technologies" }] }),
  component: () => (
    <KindListing title="Insights & Articles" description="Short reads on studying, placements and careers." kind="article" />
  ),
});
