import { createFileRoute } from "@tanstack/react-router";

import { EventNestedPage } from "@/components/events/EventNestedPage";

export const Route = createFileRoute("/compete/competitions/$slug/register")({
  head: () => ({ meta: [{ title: "Register | IQmath Technologies" }] }),
  component: CompetitionRegister,
});

function CompetitionRegister() {
  const { slug } = Route.useParams();
  return <EventNestedPage kind="competition" slug={slug} action="register" />;
}
