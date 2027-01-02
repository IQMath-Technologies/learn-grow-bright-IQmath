import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { AdminShell } from "@/components/admin/AdminShell";
import { AppLink } from "@/components/common/AppLink";
import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { ListingBadge } from "@/components/platform/status";
import { Input } from "@/components/ui/input";
import { requireAdminRoute } from "@/lib/admin-guard";
import { loaded } from "@/lib/platform/guards";
import { listAllCompetitionsFn, setTakedownFn } from "@/lib/platform/moderation.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/admin/competitions")({
  beforeLoad: () => requireAdminRoute("/admin/competitions"),
  loader: async () => loaded(await listAllCompetitionsFn()),
  head: () => ({ meta: [{ title: pageTitle("Competitions") }] }),
  component: AdminCompetitionsPage,
});

function AdminCompetitionsPage() {
  const competitions = Route.useLoaderData();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const shown = competitions.filter((row) => `${row.title} ${row.organisationName}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <AdminShell title="Competitions">
      <Input type="search" className="max-w-md bg-card" placeholder="Title or organisation" aria-label="Search competitions" value={query} onChange={(event) => setQuery(event.target.value)} />
      {shown.length === 0 ? <p className="mt-4 text-muted-foreground">No competitions to show. Drafts are private to their organiser.</p> : null}
      <ul className="mt-4 space-y-3">
        {shown.map((row) => {
          const isPublic = row.status === "published" || row.status === "cancelled";
          return (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 lg:p-6">
              <div className="min-w-0">
                <AppLink href={isPublic ? `/competitions/${row.slug}` : `/admin/review/${row.id}`} className="inline-flex min-h-11 items-center font-semibold text-navy underline-offset-4 lg:min-h-0 hover:underline">
                  {row.title}
                </AppLink>
                <p className="text-sm text-muted-foreground">
                  {row.organisationName}, {row.entryCount} {row.entryCount === 1 ? "entry" : "entries"}
                </p>
                {row.statusReason ? <p className="mt-1 text-sm">Reason: {row.statusReason}</p> : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ListingBadge status={row.status} />
                {isPublic ? (
                  <ConfirmButton
                    label="Take down"
                    title={`Take down ${row.title}?`}
                    description="It disappears from the public site and nobody can register or submit. Participants and the organiser see your reason on their pages. You can restore it later."
                    confirmLabel="Take down"
                    doneText={`${row.title} was taken down.`}
                    reasonLabel="Reason, shown to the organiser and participants"
                    action={(reason) => setTakedownFn({ data: { competitionId: row.id, removed: true, reason } })}
                    onDone={() => router.invalidate()}
                  />
                ) : null}
                {row.status === "removed" ? (
                  <ConfirmButton
                    label="Restore"
                    destructive={false}
                    title={`Restore ${row.title}?`}
                    description="It goes back to how it was before the takedown."
                    confirmLabel="Restore"
                    doneText={`${row.title} is back.`}
                    reasonLabel="Reason, kept on record"
                    action={(reason) => setTakedownFn({ data: { competitionId: row.id, removed: false, reason } })}
                    onDone={() => router.invalidate()}
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </AdminShell>
  );
}
