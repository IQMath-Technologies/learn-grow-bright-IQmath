import { createFileRoute, useRouter } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/AdminShell";
import { CompetitionDetails } from "@/components/platform/CompetitionDetails";
import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { Notice } from "@/components/platform/Notice";
import { OrganisationDecision } from "@/components/platform/OrganisationDecision";
import { ListingBadge, OrganisationBadge } from "@/components/platform/status";
import { requireAdminRoute } from "@/lib/admin-guard";
import { loaded } from "@/lib/platform/guards";
import { decideCompetitionFn, getCompetitionForReviewFn } from "@/lib/platform/moderation.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/admin/review/$id")({
  beforeLoad: () => requireAdminRoute("/admin/review"),
  loader: async ({ params }) => loaded(await getCompetitionForReviewFn({ data: { competitionId: params.id } })),
  head: () => ({ meta: [{ title: pageTitle("Review a listing") }] }),
  component: ReviewListingPage,
});

function ReviewListingPage() {
  const { competition, organisation } = Route.useLoaderData();
  const router = useRouter();
  const waiting = competition.status === "in_review";
  const verified = organisation.status === "verified";
  const backToQueue = async () => {
    await router.navigate({ to: "/admin/review" });
  };

  return (
    <AdminShell title={waiting ? "Review a listing" : "Listing"}>
      <div className="rounded-2xl border border-border bg-card p-5 lg:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <ListingBadge status={competition.status} />
          <span className="text-sm">{organisation.name}</span>
          <OrganisationBadge status={organisation.status} />
        </div>
        {waiting && !verified ? (
          <>
            <Notice tone="warn" className="mt-3">
              Verify the organisation before you approve this listing.
            </Notice>
            <OrganisationDecision organisation={organisation} onDone={() => router.invalidate()} />
          </>
        ) : null}
        {waiting ? (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
            <ConfirmButton
              label="Approve and publish"
              variant="default"
              destructive={false}
              disabled={!verified}
              title="Publish this listing?"
              description="It becomes public right away and the organiser gets an email."
              confirmLabel="Publish"
              doneText={`${competition.title} is live. The organiser gets an email.`}
              action={() => decideCompetitionFn({ data: { competitionId: competition.id, approved: true, reason: "" } })}
              onDone={backToQueue}
            />
            <ConfirmButton
              label="Ask for changes"
              title="Send it back to the organiser?"
              description="It becomes a draft again and the organiser gets an email with your reason."
              confirmLabel="Send back"
              doneText={`${competition.title} went back to the organiser.`}
              reasonLabel="What must change"
              destructive={false}
              action={(reason) => decideCompetitionFn({ data: { competitionId: competition.id, approved: false, reason } })}
              onDone={backToQueue}
            />
          </div>
        ) : null}
      </div>
      <div className="mt-4 overflow-clip rounded-2xl border border-border bg-card">
        <CompetitionDetails competition={competition} action={null} />
      </div>
    </AdminShell>
  );
}
