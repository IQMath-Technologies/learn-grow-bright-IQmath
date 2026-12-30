import { Clock, Shapes } from "lucide-react";

import { Fact, ItemTile } from "@/components/common/ItemTile";
import { HomeRow } from "@/components/home/HomeRow";
import { listingHref, sectionHref } from "@/lib/app-path";
import { kindPaths } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { openItems } from "@/lib/catalog-index";
import { imageForItem } from "@/lib/item-images";
import { listingTitle } from "@/lib/listing-title";
import { useSession } from "@/lib/session";
import { workspaceTitle, type AreaId } from "@/lib/site-data";

const rows: { area: AreaId; title: string; subtitle: string; href: string }[] = [
  { area: "practice", title: "Practise before the day", subtitle: "Skill checks, coding problems, mock tests and interviews.", href: "/practice" },
  { area: "learn", title: "Learn with a teacher", subtitle: "Courses, live sessions, workshops and mentors.", href: "/learn" },
  { area: "resources", title: "Resources", subtitle: "Articles on studying and placements, and a resume builder.", href: "/resources" },
];

/** The areas that still run on sample data, each marked with the "Coming soon" label. */
export function CatalogRows() {
  const { items } = useCatalog();
  const { user } = useSession();
  const surface = user ? "app" : "public";
  return rows.map((row) => {
    const shown = openItems(items.filter((item) => item.area === row.area)).slice(0, 12);
    if (shown.length === 0) return null;
    return (
      <HomeRow key={row.area} title={row.title} subtitle={row.subtitle} href={sectionHref(row.href, surface)} sample>
        {shown.map((item) => (
          <li key={item.id}>
            <ItemTile
              href={listingHref(item, surface)}
              image={imageForItem(item)}
              title={listingTitle(item, Boolean(user))}
              by={item.organiser}
              facts={
                <>
                  <Fact icon={<Shapes aria-hidden="true" />}>{workspaceTitle(kindPaths[item.kind].slice(1))}</Fact>
                  <Fact icon={<Clock aria-hidden="true" />}>{item.duration}</Fact>
                </>
              }
            />
          </li>
        ))}
      </HomeRow>
    );
  });
}
