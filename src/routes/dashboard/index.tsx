import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { Moment } from "@/components/platform/Moment";
import { StatusBadge } from "@/components/platform/Notice";
import { AccountPage } from "@/components/platform/PageShell";
import { OutcomeBadge, PhaseBadge } from "@/components/platform/status";
import { VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { Button } from "@/components/ui/button";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { listMyEntriesFn } from "@/lib/platform/platform.functions";
import type { EntrySummary } from "@/lib/platform/types";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/dashboard/")({
  beforeLoad: requireAccount,
  loader: async () => loaded(await listMyEntriesFn()),
  head: () => ({ meta: [{ title: pageTitle("My entries") }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const entries = Route.useLoaderData();
  return (
    <AccountPage
      title="My entries"
      actions={
        <Button asChild variant="outline">
          <AppLink href="/competitions">Find a competition</AppLink>
        </Button>
      }
    >
      <VerifyEmailNotice />
      {entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-5 py-12 text-center">
          <h2 className="text-lg font-bold text-navy">You haven't entered anything yet</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">
            Competitions you register for show up here with your team, deadlines and results.
          </p>
          <Button asChild className="mt-5">
            <AppLink href="/competitions">See what's open</AppLink>
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {entries.map((entry) => (
            <li key={entry.id}>
              <EntryRow entry={entry} />
            </li>
          ))}
        </ul>
      )}
    </AccountPage>
  );
}

function EntryRow({ entry }: { entry: EntrySummary }) {
  return (
    <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 hover:bg-accent/50 sm:p-5">
      <div className="min-w-0">
        <h2 className="font-bold text-navy">
          <AppLink href={`/dashboard/entries/${entry.id}`} className="after:absolute after:inset-0">
            {entry.competitionTitle}
          </AppLink>
        </h2>
        {entry.teamName ? <p className="text-sm text-muted-foreground">Team {entry.teamName}</p> : null}
        {entry.nextDeadline ? (
          <p className="mt-1 text-sm">
            <strong className="font-semibold">{entry.nextDeadline.label}</strong> <Moment at={entry.nextDeadline.at} />
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {entry.latestResult ? <OutcomeBadge outcome={entry.latestResult.outcome} /> : null}
        {entry.confirmed ? null : entry.phase === "closed" || entry.phase === "ended" ? (
          <StatusBadge tone="bad">Not entered</StatusBadge>
        ) : (
          <StatusBadge tone="warn">Needs {entry.membersNeeded} more</StatusBadge>
        )}
        <PhaseBadge phase={entry.phase} />
      </div>
    </div>
  );
}
