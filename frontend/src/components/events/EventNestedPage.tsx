import { ItemPlaceholder } from "@/components/common/Placeholders";
import { EventRegisterPage } from "@/components/events/EventRegisterPage";
import { EventSubmitPage } from "@/components/events/EventSubmitPage";
import { EventTeamPage } from "@/components/events/EventTeamPage";
import type { Surface } from "@/lib/app-path";
import { useCatalog } from "@/lib/catalog-context";
import type { EventKind } from "@/lib/event-kinds";

export function EventNestedPage({
  kind,
  slug,
  action,
  surface = "public",
}: {
  kind: EventKind;
  slug: string;
  action: "register" | "team" | "submit";
  surface?: Surface;
}) {
  const { items, ready } = useCatalog();
  if (!ready) {
    return <ItemPlaceholder />;
  }
  const item = items.find((entry) => entry.kind === kind && entry.slug === slug);
  if (action === "register") return <EventRegisterPage item={item} surface={surface} />;
  if (action === "team") return <EventTeamPage item={item} />;
  return <EventSubmitPage item={item} />;
}
