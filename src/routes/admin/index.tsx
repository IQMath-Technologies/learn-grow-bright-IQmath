import { createFileRoute } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/AdminShell";
import { AppLink } from "@/components/common/AppLink";
import { requireAdminRoute } from "@/lib/admin-guard";
import { canAccessAdminPath } from "@/lib/admin-types";
import { getReviewQueueFn, listContactMessagesFn, listFailedEmailsFn, searchUsersFn } from "@/lib/platform/moderation.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/admin/")({
  beforeLoad: async () => ({ admin: await requireAdminRoute("/admin") }),
  loader: async ({ context: { admin } }) => {
    const jobs: { href: string; label: string; count: number }[] = [];
    if (canAccessAdminPath(admin.role, "/admin/review")) {
      const queue = await getReviewQueueFn();
      if (queue.ok) {
        jobs.push({ href: "/admin/review", label: "Listings to review", count: queue.data.competitions.length });
        jobs.push({ href: "/admin/review", label: "Organisations to verify", count: queue.data.organisations.length });
      }
    }
    if (canAccessAdminPath(admin.role, "/admin/accounts")) {
      const [messages, emails, users] = await Promise.all([listContactMessagesFn(), listFailedEmailsFn(), searchUsersFn({ data: { query: "" } })]);
      if (messages.ok) jobs.push({ href: "/admin/contact-messages", label: "Messages to answer", count: messages.data.filter((row) => !row.handled).length });
      if (users.ok) jobs.push({ href: "/admin/accounts", label: "Deletion requests", count: users.data.filter((row) => row.deletionRequestedAt).length });
      if (emails.ok) jobs.push({ href: "/admin/emails", label: "Emails not delivered", count: emails.data.length });
    }
    return jobs;
  },
  head: () => ({ meta: [{ title: pageTitle("Admin") }] }),
  component: AdminHome,
});

function AdminHome() {
  const jobs = Route.useLoaderData();
  return (
    <AdminShell title="Waiting for you">
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {jobs.map((job) => (
          <li key={job.label}>
            <AppLink href={job.href} className="flex min-h-14 items-center justify-between gap-4 px-5 py-3 hover:bg-accent/50">
              <span className={job.count > 0 ? "font-semibold text-navy" : "text-muted-foreground"}>{job.label}</span>
              <span className={job.count > 0 ? "text-xl font-medium text-navy underline underline-offset-4" : "text-muted-foreground"}>{job.count}</span>
            </AppLink>
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
