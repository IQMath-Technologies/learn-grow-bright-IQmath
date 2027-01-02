import { createFileRoute, useRouter } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/AdminShell";
import { AppLink } from "@/components/common/AppLink";
import { Moment } from "@/components/platform/Moment";
import { OrganisationDecision } from "@/components/platform/OrganisationDecision";
import { OrganisationBadge } from "@/components/platform/status";
import { requireAdminRoute } from "@/lib/admin-guard";
import { loaded } from "@/lib/platform/guards";
import { getReviewQueueFn } from "@/lib/platform/moderation.functions";
import { organisationTypeLabels } from "@/lib/platform/types";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/admin/review/")({
  beforeLoad: () => requireAdminRoute("/admin/review"),
  loader: async () => loaded(await getReviewQueueFn()),
  head: () => ({ meta: [{ title: pageTitle("Review") }] }),
  component: ReviewPage,
});

function ReviewPage() {
  const { competitions, organisations } = Route.useLoaderData();
  const router = useRouter();
  return (
    <AdminShell title="Review">
      <h2 className="text-xl font-semibold text-navy">Listings</h2>
      {competitions.length === 0 ? (
        <p className="mt-2 text-muted-foreground">Nothing is waiting.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border rounded-2xl border border-border bg-card">
          {competitions.map((row) => (
            <li key={row.id} className="relative flex flex-wrap items-center justify-between gap-3 p-5 hover:bg-accent/50">
              <div className="min-w-0">
                <AppLink href={`/admin/review/${row.id}`} className="font-semibold text-navy after:absolute after:inset-0">
                  {row.title}
                </AppLink>
                <p className="text-sm break-words text-muted-foreground">
                  {row.organisationName}, {row.ownerName}, {row.ownerEmail}
                  {row.submittedAt ? (
                    <>
                      {", sent "}
                      <Moment at={row.submittedAt} />
                    </>
                  ) : null}
                </p>
              </div>
              <OrganisationBadge status={row.organisationStatus} />
            </li>
          ))}
        </ul>
      )}
      <h2 className="mt-8 text-xl font-semibold text-navy">Organisations</h2>
      {organisations.length === 0 ? (
        <p className="mt-2 text-muted-foreground">Nothing is waiting.</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {organisations.map((row) => (
            <li key={row.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
              <h3 className="text-lg font-semibold text-navy">{row.name}</h3>
              <p className="text-sm break-words text-muted-foreground">
                {organisationTypeLabels[row.type]}, {row.ownerName}, {row.ownerEmail}
              </p>
              {row.website ? (
                <a href={row.website} target="_blank" rel="noopener noreferrer nofollow" className="text-sm break-all text-navy underline underline-offset-4">
                  {row.website}
                </a>
              ) : null}
              {row.description ? <p className="mt-2 text-sm whitespace-pre-line">{row.description}</p> : null}
              <OrganisationDecision organisation={row} onDone={() => router.invalidate()} />
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
