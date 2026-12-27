import { createFileRoute } from "@tanstack/react-router";

import { AdminCatalog } from "@/components/admin/AdminCatalog";
import { requireAdminRoute } from "@/lib/admin-guard";

export const Route = createFileRoute("/admin/catalog/")({
  beforeLoad: () => requireAdminRoute("/admin/catalog"),
  head: () => ({ meta: [{ title: "Admin catalog | IQmath Technologies" }] }),
  component: AdminCatalog,
});
