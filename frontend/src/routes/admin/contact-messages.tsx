import { createFileRoute, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import { AdminShell } from "@/components/admin/AdminShell";
import { Moment } from "@/components/platform/Moment";
import { Problem, StatusBadge } from "@/components/platform/Notice";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { requireAdminRoute } from "@/lib/admin-guard";
import { loaded } from "@/lib/platform/guards";
import { listContactMessagesFn, setMessageHandledFn } from "@/lib/platform/moderation.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/admin/contact-messages")({
  beforeLoad: () => requireAdminRoute("/admin/contact-messages"),
  loader: async () => loaded(await listContactMessagesFn()),
  head: () => ({ meta: [{ title: pageTitle("Contact messages") }] }),
  component: ContactMessagesPage,
});

function ContactMessagesPage() {
  const messages = Route.useLoaderData();
  const router = useRouter();
  const { run, pending, problem } = useAction();

  const setHandled = async (messageId: string, handled: boolean) => {
    const result = await run(setMessageHandledFn({ data: { messageId, handled } }));
    if (!result.ok) return;
    if (handled) toast("Marked as handled.", { action: { label: "Undo", onClick: () => void setHandled(messageId, false) } });
    await router.invalidate();
  };

  return (
    <AdminShell title="Contact messages">
      <Problem message={problem} className="mb-3" />
      {messages.length === 0 ? <p className="text-muted-foreground">No messages yet.</p> : null}
      <ul className="space-y-3">
        {messages.map((message) => (
          <li key={message.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-navy">{message.topic}</p>
              {message.handled ? <StatusBadge tone="quiet">Handled</StatusBadge> : <StatusBadge tone="warn">New</StatusBadge>}
            </div>
            <p className="text-sm break-words text-muted-foreground">
              {message.name}, {message.email}, <Moment at={message.createdAt} />
            </p>
            <p className="mt-3 whitespace-pre-line">{message.message}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <a href={`mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent(`Re: ${message.topic}`)}`}>Reply by email</a>
              </Button>
              <Button type="button" variant="ghost" disabled={pending} onClick={() => void setHandled(message.id, !message.handled)}>
                {message.handled ? "Mark as new" : "Mark as handled"}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
