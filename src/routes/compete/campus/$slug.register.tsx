import { createFileRoute } from "@tanstack/react-router";

import { EventNestedPage } from "@/components/events/EventNestedPage";

export const Route = createFileRoute("/compete/campus/$slug/register")({
  head: () => ({ meta: [{ title: "Register | IQmath Technologies" }] }),
  component: CampusRegister,
});

function CampusRegister() {
  const { slug } = Route.useParams();
  return <EventNestedPage kind="campus" slug={slug} action="register" />;
}
