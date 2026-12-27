import { createFileRoute } from "@tanstack/react-router";
import { requireAdminRoute } from "@/lib/admin-guard";

import { AdminShell } from "@/components/admin/AdminShell";
import { RegistrationInbox } from "@/components/admin/RegistrationInbox";
import { useCatalog } from "@/lib/catalog-context";
import { managedCatalog } from "@/lib/catalog-store";

export const Route = createFileRoute("/admin/inbox")({
  beforeLoad: () => requireAdminRoute("/admin/inbox"),
  head: () => ({ meta: [{ title: "Registration | IQmath Technologies" }] }),
  component: AdminInbox,
});

function AdminInbox() {
  const { overrides } = useCatalog();
  return (
    <AdminShell title="Registration">
      <RegistrationInbox listings={managedCatalog(overrides)} />
    </AdminShell>
  );
}
