import { createFileRoute, Outlet, useHydrated, useLocation, useRouter, useRouterState } from "@tanstack/react-router";

import { ChipRow } from "@/components/common/ChipRow";
import { AppLink } from "@/components/common/AppLink";
import { Done } from "@/components/common/Done";
import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { Notice } from "@/components/platform/Notice";
import { AccountPage } from "@/components/platform/PageShell";
import { ListingBadge, PhaseBadge } from "@/components/platform/status";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { cancelCompetitionFn, changeListingFn, getMyCompetitionFn } from "@/lib/platform/platform.functions";
import type { CompetitionView } from "@/lib/platform/types";
import { pageTitle } from "@/lib/site-config";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/organise/competitions/$id")({
  beforeLoad: requireAccount,
  loader: async ({ params }) => loaded(await getMyCompetitionFn({ data: { competitionId: params.id } })),
  head: ({ loaderData }) => ({ meta: [{ title: pageTitle(loaderData?.title ?? "Your competition") }] }),
  component: CompetitionLayout,
});

function CompetitionLayout() {
  const competition = Route.useLoaderData();
  const pathname = useRouterState({ select: (state) => state.location.pathname.replace(/\/$/, "") });
  const base = `/organise/competitions/${competition.id}`;
  const wasPublic = competition.status !== "draft" && competition.status !== "in_review";
  const tabs = [
    { href: base, label: "Details" },
    { href: `${base}/preview`, label: "Preview" },
    ...(wasPublic
      ? [
          { href: `${base}/entries`, label: "Registrations" },
          ...competition.rounds.map((round) => ({ href: `${base}/rounds/${round.id}`, label: round.title })),
        ]
      : []),
  ];

  return (
    <AccountPage
      back={{ href: "/organise", label: "Organise" }}
      title={competition.title}
      intro={
        <div className="flex flex-wrap items-center gap-2">
          <ListingBadge status={competition.status} />
          {competition.status === "published" ? (
            <>
              <PhaseBadge phase={competition.phase} />
              <AppLink href={`/competitions/${competition.slug}`} className="inline-flex min-h-11 items-center px-1 text-sm font-medium text-navy underline underline-offset-4">
                Public page
              </AppLink>
            </>
          ) : null}
        </div>
      }
      actions={<ListingActions competition={competition} />}
    >
      <StatusNotice competition={competition} />
      <nav aria-label="Competition" className="mb-8">
        <ChipRow>
        {tabs.map((tab) => (
          <AppLink
            key={tab.href}
            href={tab.href}
            keepScroll
            aria-current={pathname === tab.href ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium",
              pathname === tab.href ? "bg-primary text-primary-foreground" : "bg-secondary text-navy hover:bg-accent",
            )}
          >
            {tab.label}
          </AppLink>
        ))}
        </ChipRow>
      </nav>
      <Outlet />
    </AccountPage>
  );
}

function StatusNotice({ competition }: { competition: CompetitionView }) {
  // The server cannot see this mark, so it counts only once the page is running in the browser.
  const hydrated = useHydrated();
  const justSent = useLocation({ select: (location) => location.state.justSentForReview === true });
  switch (competition.status) {
    case "draft":
      return competition.statusReason ? (
        <Notice tone="warn" className="mb-6">
          Our team asked for changes: {competition.statusReason} Fix them and send it for review again.
        </Notice>
      ) : null;
    case "in_review":
      return hydrated && justSent ? (
        <div className="mb-6">
          <Done title="Sent for review">
            Our team checks it and emails you when it is decided. To change something before then, withdraw it from review.
          </Done>
        </div>
      ) : <Notice className="mb-6">Our team is checking this listing. We email you when it is decided. To change something, withdraw it from review first.</Notice>;
    case "cancelled":
    case "removed":
      return (
        <Notice tone="bad" className="mb-6">
          {competition.status === "cancelled" ? "You cancelled this competition." : "Our team took this listing down."}
          {competition.statusReason ? ` Reason: ${competition.statusReason}` : ""}
        </Notice>
      );
    default:
      return null;
  }
}

function ListingActions({ competition }: { competition: CompetitionView }) {
  const router = useRouter();
  const refresh = () => router.invalidate();
  if (competition.status === "in_review") {
    return (
      <ConfirmButton
        label="Withdraw from review"
        title="Withdraw from review?"
        description="It becomes a draft again so you can change it. Send it for review again when it is ready."
        confirmLabel="Withdraw"
        doneText="It is a draft again. You can change it now."
        destructive={false}
        action={() => changeListingFn({ data: { competitionId: competition.id, action: "withdraw" } })}
        onDone={refresh}
      />
    );
  }
  if (competition.status === "draft") {
    return (
      <ConfirmButton
        label="Delete draft"
        title="Delete this draft?"
        description="The draft and everything in it is removed for good."
        confirmLabel="Delete"
        doneText="Draft deleted."
        action={() => changeListingFn({ data: { competitionId: competition.id, action: "delete" } })}
        onDone={async () => {
          await router.navigate({ to: "/organise", ignoreBlocker: true });
        }}
      />
    );
  }
  if (competition.status === "published" && competition.phase !== "ended") {
    return (
      <ConfirmButton
        label="Cancel competition"
        title="Cancel this competition?"
        description="Registration and submissions stop, and everyone who registered gets an email with your reason. This cannot be undone."
        confirmLabel="Cancel the competition"
        reasonLabel="Reason, shown to participants"
        action={(reason) => cancelCompetitionFn({ data: { competitionId: competition.id, reason } })}
        onDone={refresh}
      />
    );
  }
  return null;
}
