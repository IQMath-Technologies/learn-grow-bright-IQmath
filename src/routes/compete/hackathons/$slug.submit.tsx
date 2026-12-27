import { createFileRoute } from "@tanstack/react-router";

import { EventNestedPage } from "@/components/events/EventNestedPage";

export const Route = createFileRoute("/compete/hackathons/$slug/submit")({
  head: () => ({ meta: [{ title: "Submission | IQmath Technologies" }] }),
  component: HackathonSubmit,
});

function HackathonSubmit() {
  const { slug } = Route.useParams();
  return <EventNestedPage kind="hackathon" slug={slug} action="submit" />;
}
