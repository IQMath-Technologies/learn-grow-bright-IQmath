import { ClientOnly, createFileRoute, getRouteApi } from "@tanstack/react-router";

import { ListPlaceholder } from "@/components/common/Placeholders";
import { BannerPanel } from "@/components/platform/BannerPanel";
import { CompetitionDetails } from "@/components/platform/CompetitionDetails";
import { CompetitionForm } from "@/components/platform/CompetitionForm";
import { useTimeZone } from "@/components/platform/Moment";

export const Route = createFileRoute("/organise/competitions/$id/")({ component: DetailsTab });

const parent = getRouteApi("/organise/competitions/$id");

function DetailsTab() {
  const competition = parent.useLoaderData();
  const zone = useTimeZone();
  if (competition.status !== "draft" && competition.status !== "published") {
    return <CompetitionDetails competition={competition} action={null} />;
  }
  // New rounds get their ids when saved, and a new key makes the form take them over.
  const formKey = `${competition.id}-${competition.status}-${competition.rounds.map((round) => round.id).join("-")}`;
  return (
    <div className="max-w-3xl space-y-8">
      <BannerPanel competitionId={competition.id} bannerUrl={competition.bannerUrl} />
      <p className="text-sm text-muted-foreground">Dates and times below are in your time zone ({zone}). Visitors see them in theirs.</p>
      <ClientOnly fallback={<ListPlaceholder />}>
        <CompetitionForm key={formKey} competition={competition} />
      </ClientOnly>
    </div>
  );
}
