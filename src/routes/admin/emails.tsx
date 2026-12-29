import { createFileRoute, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import { AdminShell } from "@/components/admin/AdminShell";
import { Moment } from "@/components/platform/Moment";
import { Problem, StatusBadge } from "@/components/platform/Notice";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { requireAdminRoute } from "@/lib/admin-guard";
import { loaded } from "@/lib/platform/guards";
import { listFailedEmailsFn, retryFailedEmailsFn } from "@/lib/platform/moderation.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/admin/emails")({
  beforeLoad: () => requireAdminRoute("/admin/emails"),
  loader: async () => loaded(await listFailedEmailsFn()),
  head: () => ({ meta: [{ title: pageTitle("Emails not delivered") }] }),
  component: EmailsPage,
});

function EmailsPage() {
  const emails = Route.useLoaderData();
  const router = useRouter();
  const { run, pending, problem } = useAction();

  const retry = async () => {
    const result = await run(retryFailedEmailsFn());
    if (!result.ok) return;
    toast.success("Trying again now. Reload in a minute to see what is left.");
    await router.invalidate();
  };

  return (
    <AdminShell title="Emails not delivered">
      <p className="text-muted-foreground">Emails that failed. Waiting ones are tried again by themselves.</p>
      <Problem message={problem} className="mt-3" />
      {emails.length === 0 ? (
        <p className="mt-4">Everything was sent.</p>
      ) : (
        <>
          <Button type="button" className="mt-4" disabled={pending} onClick={() => void retry()}>
            Try all again
          </Button>
          <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
            {emails.map((email) => (
              <li key={email.id} className="p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-navy">{email.subject}</p>
                  <StatusBadge tone={email.status === "failed" ? "bad" : "warn"}>{email.status === "failed" ? "Failed" : "Waiting"}</StatusBadge>
                </div>
                <p className="break-words text-muted-foreground">
                  To {email.recipient} · <Moment at={email.createdAt} /> · {email.attempts} tries
                </p>
                <p className="mt-1 break-words">{email.lastError}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminShell>
  );
}
