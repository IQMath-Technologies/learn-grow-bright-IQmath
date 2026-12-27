import { DetailPage } from "@/components/app/DetailPage";
import { EventDetailPage } from "@/components/events/EventDetailPage";
import { HiringTrackPage } from "@/components/practice/HiringTrackPage";
import { InterviewPracticePage } from "@/components/practice/InterviewPracticePage";
import { MockTestDetailPage } from "@/components/practice/MockTestDetailPage";
import { useCatalog } from "@/lib/catalog-context";
import type { Surface } from "@/lib/app-path";
import type { ListingKind } from "@/lib/catalog";
import { isEventKind } from "@/lib/event-kinds";

export function CatalogDetail({
  kind,
  slug,
  surface = "public",
}: {
  kind: ListingKind;
  slug: string;
  surface?: Surface;
}) {
  const { items, ready } = useCatalog();
  if (!ready) {
    return (
      <p className="container-page py-8 text-sm text-muted-foreground">
        Loading listing…
      </p>
    );
  }
  if (kind === "hiring-track") return <HiringTrackPage slug={slug} surface={surface} />;
  if (kind === "mock-test") return <MockTestDetailPage slug={slug} surface={surface} />;
  if (kind === "mock-interview") return <InterviewPracticePage slug={slug} surface={surface} />;
  const item = items.find((entry) => entry.kind === kind && entry.slug === slug);
  if (isEventKind(kind)) return <EventDetailPage item={item} surface={surface} />;
  return <DetailPage item={item} surface={surface} />;
}
