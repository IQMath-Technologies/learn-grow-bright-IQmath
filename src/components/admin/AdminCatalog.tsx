import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { AdminShell } from "@/components/admin/AdminShell";
import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { kindLabels, kindPaths, type CatalogItem, type ListingKind } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import {
  kindAreas,
  listingKinds,
  managedCatalog,
  removeListing,
  saveListing,
  type CatalogOverrides,
} from "@/lib/catalog-store";
import { areas, type Area } from "@/lib/site-data";

function sectionTitle(kind: ListingKind) {
  const href = kindPaths[kind];
  for (const area of areas) {
    const match = area.items.find((item) => item.href === href);
    if (match) return match.name;
  }
  return kindLabels[kind];
}

function kindsForArea(area: Area) {
  return area.items.flatMap((item) => {
    const kind = listingKinds.find((entry) => kindPaths[entry] === item.href);
    return kind ? [kind] : [];
  });
}

export function AdminCatalog() {
  const { overrides, saveOverrides } = useCatalog();
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("all");
  const [kind, setKind] = useState("all");
  const items = managedCatalog(overrides);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesQuery = !q || [item.title, item.slug, item.category, item.organiser].join(" ").toLowerCase().includes(q);
      const matchesArea = area === "all" || item.area === area;
      const matchesKind = kind === "all" || item.kind === kind;
      return matchesQuery && matchesArea && matchesKind;
    });
  }, [area, items, kind, query]);

  const visibleAreas = areas.filter((entry) => area === "all" || entry.id === area);
  const filtersActive = query.trim().length > 0 || area !== "all" || kind !== "all";

  return (
    <AdminShell title="Catalog">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Add, edit, feature, hide or delete courses, practice, events and resources.
        </p>
        <Button asChild className="rounded-full">
          <AppLink href="/admin/catalog/new">Add listing</AppLink>
        </Button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <AdminField label="Search">
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search catalog" />
        </AdminField>
        <AdminField label="Area">
          <select
            className="h-11 w-full rounded-md border border-input px-2 text-base lg:h-9 lg:text-sm"
            value={area}
            onChange={(event) => setArea(event.target.value)}
          >
            <option value="all">All areas</option>
            {areas.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title}
              </option>
            ))}
          </select>
        </AdminField>
        <AdminField label="Section">
          <select
            className="h-11 w-full rounded-md border border-input px-2 text-base lg:h-9 lg:text-sm"
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <option value="all">All sections</option>
            {listingKinds.map((entry) => (
              <option key={entry} value={entry}>
                {sectionTitle(entry)}
              </option>
            ))}
          </select>
        </AdminField>
      </div>
      {visible.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {items.length === 0
            ? "No listings yet. Add a listing to publish it on the site."
            : "No listings match these filters."}
        </p>
      ) : null}
      <div className="mt-6 space-y-8">
        {visibleAreas.map((entry) => (
          <CatalogAreaSection
            key={entry.id}
            area={entry}
            items={visible}
            kindFilter={kind}
            hideEmpty={filtersActive}
            overrides={overrides}
            saveOverrides={saveOverrides}
          />
        ))}
      </div>
    </AdminShell>
  );
}

function CatalogAreaSection({
  area,
  items,
  kindFilter,
  hideEmpty,
  overrides,
  saveOverrides,
}: {
  area: Area;
  items: CatalogItem[];
  kindFilter: string;
  hideEmpty: boolean;
  overrides: CatalogOverrides;
  saveOverrides: (next: CatalogOverrides) => void;
}) {
  const kinds = kindsForArea(area).filter((entry) => kindFilter === "all" || entry === kindFilter);
  const sections = kinds
    .map((entry) => ({
      kind: entry,
      listings: items.filter((item) => item.kind === entry),
    }))
    .filter((section) => !hideEmpty || section.listings.length > 0);

  if (sections.length === 0) return null;

  return (
    <section className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{area.number}</p>
        <h2 className="font-display text-xl font-bold text-navy">{area.title}</h2>
        <p className="text-sm text-muted-foreground">{area.description}</p>
      </div>
      <div className="space-y-4">
        {sections.map((section) => (
          <section key={section.kind} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold text-navy">{sectionTitle(section.kind)}</h3>
              <p className="text-sm text-muted-foreground">
                {section.listings.length} {section.listings.length === 1 ? "listing" : "listings"}
              </p>
            </div>
            {section.listings.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No listings in this section.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {section.listings.map((item) => (
                  <CatalogListingCard
                    key={item.id}
                    item={item}
                    overrides={overrides}
                    saveOverrides={saveOverrides}
                  />
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </section>
  );
}

function CatalogListingCard({
  item,
  overrides,
  saveOverrides,
}: {
  item: CatalogItem;
  overrides: CatalogOverrides;
  saveOverrides: (next: CatalogOverrides) => void;
}) {
  const hidden = overrides.hidden.includes(item.id);
  return (
    <li className="rounded-xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-navy">{item.title}</p>
          <p className="text-sm text-muted-foreground">
            {item.status} · {kindAreas[item.kind]}
            {hidden ? " · hidden" : ""}
            {item.featured ? " · featured" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <AppLink href={`/admin/catalog/${item.id}`}>Edit</AppLink>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              saveOverrides(saveListing(overrides, { ...item, featured: !item.featured }));
            }}
          >
            {item.featured ? "Unfeature" : "Feature"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              saveOverrides({
                ...overrides,
                hidden: hidden ? overrides.hidden.filter((id) => id !== item.id) : [...overrides.hidden, item.id],
              });
            }}
          >
            {hidden ? "Show" : "Hide"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              saveOverrides(removeListing(overrides, item.id));
              toast.success(
                overrides.extras.some((entry) => entry.id === item.id)
                  ? "Listing removed."
                  : "Listing hidden from the site.",
              );
            }}
          >
            Delete
          </Button>
        </div>
      </div>
    </li>
  );
}
