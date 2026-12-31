import { createFileRoute } from "@tanstack/react-router";

import { EmptyState } from "@/components/app/EmptyState";
import { CategoryTiles } from "@/components/home/CategoryTiles";
import { AppLink } from "@/components/common/AppLink";
import { SectionHeading } from "@/components/common/SectionHeading";
import { Moment } from "@/components/platform/Moment";
import { StatusBadge } from "@/components/platform/Notice";
import { AccountPage } from "@/components/platform/PageShell";
import { OutcomeBadge, PhaseBadge } from "@/components/platform/status";
import { VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { Button } from "@/components/ui/button";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { listMyEntriesFn } from "@/lib/platform/platform.functions";
import type { EntrySummary } from "@/lib/platform/types";
import { useSession } from "@/lib/session";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/dashboard/")({
  beforeLoad: requireAccount,
  loader: async () => loaded(await listMyEntriesFn()),
  head: () => ({ meta: [{ title: pageTitle("Overview") }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const entries = Route.useLoaderData();
  const { user } = useSession();
  const firstName = user?.name.trim().split(/\s+/)[0];
  return (
    <AccountPage
      title={firstName ? `Hello, ${firstName}` : "Overview"}
      intro={
        entries.length === 0
          ? "Pick a place to start."
          : `You are in ${entries.length} ${entries.length === 1 ? "competition" : "competitions"}.`
      }
    >
      <VerifyEmailNotice />
      {entries.length === 0 ? (
        <>
          <CategoryTiles />
          <section className="mt-8 lg:mt-12">
            <SectionHeading title="My entries" />
            <div className="mt-4">
              <EmptyState
                title="You haven't entered anything yet"
                note="Competitions you register for show up here with your team, deadlines and results."
                action={
                  <Button asChild className="h-11">
                    <AppLink href="/competitions">Find a competition</AppLink>
                  </Button>
                }
              />
            </div>
          </section>
        </>
      ) : (
        <>
          <section>
            <SectionHeading
              title="My entries"
              action={
                <Button asChild variant="outline" className="h-11">
                  <AppLink href="/competitions">Find a competition</AppLink>
                </Button>
              }
            />
            <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <EntryRow entry={entry} />
                </li>
              ))}
            </ul>
          </section>
          <section className="mt-8 lg:mt-12">
            <SectionHeading title="Everything else" />
            <div className="mt-4">
              <CategoryTiles />
            </div>
          </section>
        </>
      )}
    </AccountPage>
  );
}

function EntryRow({ entry }: { entry: EntrySummary }) {
  return (
    <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5 hover:bg-accent/50 lg:p-6">
      <div className="min-w-0">
        <h3 className="text-lg font-semibold text-navy">
          <AppLink href={`/dashboard/entries/${entry.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
            {entry.competitionTitle}
          </AppLink>
        </h3>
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
