import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { MyEventsPage } from "@/components/events/MyEventsPage";

export const Route = createFileRoute("/dashboard/registrations")({
  head: () => ({ meta: [{ title: "My Events | IQmath Technologies" }] }),
  component: () => (
    <DashboardShell title="My Events">
      <MyEventsPage />
    </DashboardShell>
  ),
});
