import { useMemo, useState } from "react";

import { ListingResults } from "@/components/app/ListingPage";
import { AppLink } from "@/components/common/AppLink";
import { PageTitle } from "@/components/common/PageTitle";
import { ToggleChips } from "@/components/common/ToggleChips";
import { appCatalogPath } from "@/lib/app-path";
import { useCatalog } from "@/lib/catalog-context";
import { kindLabels, type ListingKind } from "@/lib/catalog";
import { finishFor } from "@/lib/finishes";
import { artForHref } from "@/lib/item-images";
import { useSession } from "@/lib/session";
import { areas, homeTiles } from "@/lib/site-data";
import { cn } from "@/lib/utils";

const kinds = Object.keys(kindLabels).filter((kind): kind is ListingKind => kind in kindLabels);

export function ExplorePage() {
  const { items, features } = useCatalog();
  const { user } = useSession();
  const [area, setArea] = useState<string>("all");
  const [kind, setKind] = useState<string>("all");
  const visibleTiles = homeTiles.filter((tile) => features.homeTiles.includes(tile.href));

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesArea = area === "all" || item.area === area;
      const matchesKind = kind === "all" || item.kind === kind;
      return matchesArea && matchesKind;
    });
  }, [area, items, kind]);

  if (!features.explore) {
    return (
      <div className="container-page py-8 lg:py-12">
        <p className="text-muted-foreground">Explore is turned off for now. Use the menu to open a section.</p>
      </div>
    );
  }

  const types = kinds.filter((entry) => items.some((item) => item.kind === entry && item.area === area));

  return (
    <div className="pb-12">
      <PageTitle title="Explore everything" description="Courses, practice, competitions, mentors and resources in one place." />
      <div className="container-page">
        <ul className="scroll-row mt-6 pb-1 lg:mt-8">
          {visibleTiles.map((tile) => (
            <li key={tile.href} className="w-32">
              <AppLink
                href={user ? appCatalogPath(tile.href) : tile.href}
                className={cn(
                  "card-hover flex h-full flex-col rounded-2xl p-3 text-sm leading-tight font-semibold text-navy",
                  finishFor(artForHref(tile.href), "soft"),
                )}
              >
                {tile.label}
                <img src={artForHref(tile.href) ?? tile.image} alt="" className="mt-auto aspect-square w-full object-contain" />
              </AppLink>
            </li>
          ))}
        </ul>
        <section className="mt-8 lg:mt-12">
          <h2 className="text-2xl font-semibold text-navy lg:text-3xl">All listings</h2>
          <div className="mt-4 space-y-3">
            <ToggleChips
              label="Area"
              options={[{ value: "all", label: "All areas" }, ...areas.map((entry) => ({ value: entry.id, label: entry.title }))]}
              value={area}
              onChange={(next) => {
                setArea(next);
                setKind("all");
              }}
            />
            {area === "all" || types.length < 2 ? null : (
              <ToggleChips
                label="Type"
                options={[{ value: "all", label: "All types" }, ...types.map((entry) => ({ value: entry, label: kindLabels[entry] }))]}
                value={kind}
                onChange={setKind}
              />
            )}
          </div>
          <div className="mt-6">
            <ListingResults label="all listings" items={filtered} />
          </div>
        </section>
      </div>
    </div>
  );
}
