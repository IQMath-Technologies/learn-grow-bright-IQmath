import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/learn/mentorships/")({
  head: () => ({ meta: [{ title: "Mentorship | IQmath Technologies" }] }),
  component: () => (
    <KindListing title="Mentorship" description="One-to-one time with a mentor." kind="mentorship" />
  ),
});
