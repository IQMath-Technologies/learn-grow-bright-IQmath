import { createFileRoute } from "@tanstack/react-router";

import { KindListing } from "@/components/app/KindListing";

export const Route = createFileRoute("/practice/skills/")({
  head: () => ({ meta: [{ title: "Skill Assessments | IQmath Technologies" }] }),
  component: () => (
    <KindListing
      title="Skill Assessments"
      description="Short drills, one topic at a time."
      kind="skill-topic"
    />
  ),
});
