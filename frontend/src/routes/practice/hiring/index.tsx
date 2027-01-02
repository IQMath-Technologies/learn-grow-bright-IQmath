import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/practice/hiring/")({
  head: () => ({ meta: [{ title: "Placement Prep | IQmath Technologies" }] }),
  component: () => (
    <KindListing
      title="Placement Prep"
      description="Practise a company's hiring process, round by round."
      kind="hiring-track"
    />
  ),
});
