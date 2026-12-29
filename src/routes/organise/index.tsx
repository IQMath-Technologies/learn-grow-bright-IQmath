import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { Moment } from "@/components/platform/Moment";
import { AccountPage, Panel } from "@/components/platform/PageShell";
import { ListingBadge, OrganisationBadge, PhaseBadge } from "@/components/platform/status";
import { VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { Button } from "@/components/ui/button";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { listMyCompetitionsFn, listMyOrganisationsFn } from "@/lib/platform/platform.functions";
import { organisationTypeLabels } from "@/lib/platform/types";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/organise/")({
  beforeLoad: requireAccount,
  loader: async () => {
    const [organisations, competitions] = await Promise.all([listMyOrganisationsFn(), listMyCompetitionsFn()]);
    return { organisations: loaded(organisations), competitions: loaded(competitions) };
  },
  head: () => ({ meta: [{ title: pageTitle("Organise") }] }),
  component: OrganisePage,
});

function OrganisePage() {
  const { organisations, competitions } = Route.useLoaderData();

  if (organisations.length === 0) {
    return (
      <AccountPage title="Host a competition">
        <VerifyEmailNotice next="/organise" />
        <Panel className="max-w-2xl">
          <h2 className="text-lg font-bold text-navy">Start with your organisation</h2>
          <p className="mt-2 text-muted-foreground">
            Tell us which college, company or club is hosting. Our team checks it once, together with your first competition. You can prepare the
            competition while you wait.
          </p>
          <Button asChild className="mt-5">
            <AppLink href="/organise/organisations/new">Add your organisation</AppLink>
          </Button>
        </Panel>
      </AccountPage>
    );
  }

  return (
    <AccountPage
      title="Your competitions"
      actions={
        <Button asChild>
          <AppLink href="/organise/competitions/new">New competition</AppLink>
        </Button>
      }
    >
      <VerifyEmailNotice next="/organise" />
      {competitions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card px-5 py-12 text-center text-muted-foreground">
          No competitions yet. Create one, save it as a draft and send it for review when it is ready.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {competitions.map((competition) => (
            <li key={competition.id} className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 hover:bg-accent/50 sm:p-5">
              <div className="min-w-0">
                <h2 className="font-bold text-navy">
                  <AppLink href={`/organise/competitions/${competition.id}`} className="after:absolute after:inset-0">
                    {competition.title}
                  </AppLink>
                </h2>
                <p className="text-sm text-muted-foreground">
                  {competition.organisationName}
                  {competition.registrationClosesAt ? (
                    <>
                      {" · "}Registration closes <Moment at={competition.registrationClosesAt} dayOnly />
                    </>
                  ) : null}
                </p>
                {competition.status === "draft" && competition.statusReason ? (
                  <p className="mt-1 text-sm text-warn-ink">Changes needed: {competition.statusReason}</p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {competition.status === "published" ? (
                  <>
                    <span className="text-sm">
                      {competition.entryCount} {competition.entryCount === 1 ? "entry" : "entries"}
                    </span>
                    <PhaseBadge phase={competition.phase} />
                  </>
                ) : (
                  <ListingBadge status={competition.status} />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-navy">Your organisations</h2>
        <Button asChild variant="outline">
          <AppLink href="/organise/organisations/new">Add another</AppLink>
        </Button>
      </div>
      <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
        {organisations.map((organisation) => (
          <li key={organisation.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <h3 className="font-semibold text-navy">{organisation.name}</h3>
              <p className="text-sm text-muted-foreground">{organisationTypeLabels[organisation.type]}</p>
              {organisation.statusReason ? <p className="mt-1 text-sm text-warn-ink">{organisation.statusReason}</p> : null}
            </div>
            <div className="flex items-center gap-2">
              <OrganisationBadge status={organisation.status} />
              <Button asChild variant="ghost">
                <AppLink href={`/organise/organisations/${organisation.id}`}>Edit</AppLink>
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </AccountPage>
  );
}
