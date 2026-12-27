import { createFileRoute } from "@tanstack/react-router";

import { EventNestedPage } from "@/components/events/EventNestedPage";

export const Route = createFileRoute("/learn/workshops/$slug/register")({
  head: () => ({ meta: [{ title: "Register | IQmath Technologies" }] }),
  component: WorkshopRegister,
});

function WorkshopRegister() {
  const { slug } = Route.useParams();
  return <EventNestedPage kind="workshop" slug={slug} action="register" />;
}
