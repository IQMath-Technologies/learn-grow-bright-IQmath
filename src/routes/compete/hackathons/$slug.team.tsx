import { createFileRoute } from "@tanstack/react-router";

import { EventNestedPage } from "@/components/events/EventNestedPage";

export const Route = createFileRoute("/compete/hackathons/$slug/team")({
  head: () => ({ meta: [{ title: "Team | IQmath Technologies" }] }),
  component: HackathonTeam,
});

function HackathonTeam() {
  const { slug } = Route.useParams();
  return <EventNestedPage kind="hackathon" slug={slug} action="team" />;
}
