import { ListingPage } from "@/components/app/ListingPage";
import { ListPlaceholder } from "@/components/common/Placeholders";
import { EventListing } from "@/components/events/EventListing";
import { PracticeCatalog } from "@/components/practice/PracticeCatalog";
import { useCatalog } from "@/lib/catalog-context";
import type { Surface } from "@/lib/app-path";
import type { ListingKind, ListingStatus } from "@/lib/catalog";
import { isEventKind } from "@/lib/event-kinds";
import { mcqKindFromListing } from "@/lib/mcq-data";

export function KindListing({
  kind,
  title,
  description,
  statuses,
  surface = "public",
}: {
  kind: ListingKind;
  title: string;
  description: string;
  statuses?: ListingStatus[];
  surface?: Surface;
}) {
  const { items, ready } = useCatalog();
  const listings = items.filter((item) => item.kind === kind);
  if (mcqKindFromListing(kind)) {
    return <PracticeCatalog kind={kind} title={title} description={description} />;
  }
  if (isEventKind(kind)) {
    return <EventListing kind={kind} title={title} description={description} surface={surface} />;
  }
  if (!ready) {
    return <ListPlaceholder />;
  }
  if (statuses) {
    return (
      <ListingPage
        title={title}
        description={description}
        items={listings}
        statuses={statuses}
        surface={surface}
      />
    );
  }
  return <ListingPage title={title} description={description} items={listings} surface={surface} />;
}
