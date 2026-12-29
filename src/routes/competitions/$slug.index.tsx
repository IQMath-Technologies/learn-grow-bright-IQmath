import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { CompetitionDetails } from "@/components/platform/CompetitionDetails";
import { CopyButton } from "@/components/platform/CopyButton";
import { Notice } from "@/components/platform/Notice";
import { Button } from "@/components/ui/button";
import { loaded } from "@/lib/platform/guards";
import { findMyEntryFn, getCompetitionFn } from "@/lib/platform/platform.functions";
import type { CompetitionPhase } from "@/lib/platform/types";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/competitions/$slug/")({
  loader: async ({ params }) => {
    const [found, entry] = await Promise.all([
      getCompetitionFn({ data: { slug: params.slug } }),
      findMyEntryFn({ data: { slug: params.slug } }),
    ]);
    return { ...loaded(found), entryId: entry.ok ? entry.data : null };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { competition, siteUrl } = loaderData;
    const title = pageTitle(competition.title);
    const url = `${siteUrl}/competitions/${competition.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: competition.summary },
        { property: "og:title", content: title },
        { property: "og:description", content: competition.summary },
        { property: "og:url", content: url },
        ...(competition.bannerUrl
          ? [
              { property: "og:image", content: `${siteUrl}${competition.bannerUrl}` },
              { name: "twitter:image", content: `${siteUrl}${competition.bannerUrl}` },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: CompetitionPage,
});

const closedText: Record<Exclude<CompetitionPhase, "open">, string> = {
  opening_soon: "Registration has not opened yet",
  closed: "Registration has closed",
  ended: "This competition has ended",
  cancelled: "Cancelled",
};

function CompetitionPage() {
  const { competition, entryId, siteUrl } = Route.useLoaderData();
  return (
    <CompetitionDetails
      competition={competition}
      standing={competition}
      action={
        <div className="space-y-2">
          {competition.phase === "cancelled" ? (
            <Notice tone="bad">
              The organiser cancelled this competition.
              {competition.statusReason ? ` Reason: ${competition.statusReason}` : ""}
            </Notice>
          ) : null}
          {entryId ? (
            <Button asChild size="lg" className="w-full">
              <AppLink href={`/dashboard/entries/${entryId}`}>Go to your entry</AppLink>
            </Button>
          ) : competition.phase === "open" ? (
            <Button asChild size="lg" className="w-full">
              <AppLink href={`/competitions/${competition.slug}/register`}>Register</AppLink>
            </Button>
          ) : (
            <Button type="button" size="lg" className="w-full" disabled>
              {closedText[competition.phase]}
            </Button>
          )}
          <CopyButton text={`${siteUrl}/competitions/${competition.slug}`} label="Copy link to share" className="w-full" />
          <AppLink
            href={`/contact?report=${competition.slug}`}
            className="flex min-h-11 items-center justify-center text-sm text-muted-foreground underline"
          >
            Report this listing
          </AppLink>
        </div>
      }
    />
  );
}
