import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/practice/interviews/")({
  head: () => ({ meta: [{ title: "Mock Interviews | IQmath Technologies" }] }),
  component: () => (
    <KindListing
      title="Mock Interviews"
      description="Practise an interview and get feedback."
      kind="mock-interview"
    />
  ),
});
