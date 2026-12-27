import { createFileRoute } from "@tanstack/react-router";

import { EventNestedPage } from "@/components/events/EventNestedPage";

export const Route = createFileRoute("/compete/hackathons/$slug/register")({
  head: () => ({ meta: [{ title: "Register | IQmath Technologies" }] }),
  component: HackathonRegister,
});

function HackathonRegister() {
  const { slug } = Route.useParams();
  return <EventNestedPage kind="hackathon" slug={slug} action="register" />;
}
