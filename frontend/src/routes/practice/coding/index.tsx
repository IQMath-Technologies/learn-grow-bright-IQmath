import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/practice/coding/")({
  head: () => ({ meta: [{ title: "Coding Lab | IQmath Technologies" }] }),
  component: () => (
    <KindListing
      title="Coding Lab"
      description="Problems to solve right in your browser."
      kind="coding"
    />
  ),
});
