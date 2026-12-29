import { createFileRoute } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/AdminShell";
import { StaffAdmin } from "@/components/admin/StaffAdmin";
import { requireAdminRoute } from "@/lib/admin-guard";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/admin/users")({
  beforeLoad: () => requireAdminRoute("/admin/users"),
  head: () => ({ meta: [{ title: pageTitle("Staff") }] }),
  component: StaffPage,
});

function StaffPage() {
  return (
    <AdminShell title="Staff">
      <StaffAdmin />
    </AdminShell>
  );
}
