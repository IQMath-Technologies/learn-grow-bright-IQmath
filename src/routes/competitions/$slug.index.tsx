import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { CompetitionDetails } from "@/components/platform/CompetitionDetails";
import { CopyButton } from "@/components/platform/CopyButton";
import { Notice } from "@/components/platform/Notice";
import { VerifyEmailNotice } from "@/components/platform/VerifyEmail";
import { Button } from "@/components/ui/button";
import { loaded } from "@/lib/platform/guards";
import { findMyEntryFn, getCompetitionFn } from "@/lib/platform/platform.functions";
import type { CompetitionPhase } from "@/lib/platform/types";
import { useSession } from "@/lib/session";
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

function MainButton({ className }: { className: string }) {
  const { competition, entryId } = Route.useLoaderData();
  if (entryId) {
    return (
      <Button asChild size="xl" className={className}>
        <AppLink href={`/dashboard/entries/${entryId}`}>Go to your entry</AppLink>
      </Button>
    );
  }
  if (competition.phase === "open") {
    return (
      <Button asChild size="xl" className={className}>
        <AppLink href={`/competitions/${competition.slug}/register`}>Register</AppLink>
      </Button>
    );
  }
  return (
    <Button type="button" size="xl" className={className} disabled>
      {closedText[competition.phase]}
    </Button>
  );
}

/** Says before the form, not after it, that registering needs a confirmed email. */
function EmailFirst({ slug }: { slug: string }) {
  const { ready, user } = useSession();
  if (!ready || user?.emailVerified) return null;
  return user ? (
    <VerifyEmailNotice next={`/competitions/${slug}/register`} />
  ) : (
    <p className="py-1 text-center text-sm text-pretty text-muted-foreground">You need a free account with a confirmed email to register.</p>
  );
}

function CompetitionPage() {
  const { competition, siteUrl, entryId } = Route.useLoaderData();
  return (
    <CompetitionDetails
      competition={competition}
      standing={competition}
      back={{ href: "/competitions", label: "Competitions" }}
      bar={<MainButton className="w-full" />}
      action={
        <div className="space-y-2">
          {competition.phase === "cancelled" ? (
            <Notice tone="bad">
              The organiser cancelled this competition.
              {competition.statusReason ? ` Reason: ${competition.statusReason}` : ""}
            </Notice>
          ) : null}
          <MainButton className="hidden w-full lg:inline-flex" />
          {competition.phase === "open" && !entryId ? <EmailFirst slug={competition.slug} /> : null}
          <CopyButton text={`${siteUrl}/competitions/${competition.slug}`} label="Copy link to share" className="h-11 w-full lg:h-11" />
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
