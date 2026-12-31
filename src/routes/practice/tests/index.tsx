import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/practice/tests/")({
  head: () => ({ meta: [{ title: "Mock Tests | IQmath Technologies" }] }),
  component: () => (
    <KindListing
      title="Mock Tests"
      description="Timed tests with your score at the end."
      kind="mock-test"
    />
  ),
});
