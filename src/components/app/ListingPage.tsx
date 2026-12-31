import { useRouterState } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { EmptyState } from "@/components/app/EmptyState";
import { OpportunityCard } from "@/components/app/OpportunityCard";
import { PageTitle } from "@/components/common/PageTitle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Surface } from "@/lib/app-path";
import type { CatalogItem, ListingStatus } from "@/lib/catalog";
import { artForHref } from "@/lib/item-images";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

export function ListingPage({
  title,
  description,
  items,
  surface = "public",
}: {
  title: string;
  description: string;
  items: CatalogItem[];
  statuses?: ListingStatus[];
  surface?: Surface;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const listingPath = pathname.startsWith("/dashboard/catalog")
    ? pathname.slice("/dashboard/catalog".length) || pathname
    : pathname;

  return (
    <div className="pb-12">
      <PageTitle title={title} description={description} art={artForHref(listingPath)} />
      <div className="container-page pt-6 lg:pt-8">
        <ListingResults label={title} items={items} surface={surface} />
      </div>
    </div>
  );
}

/** A search box, how many listings there are, the cards and the page buttons. */
export function ListingResults({
  label,
  items,
  surface = "public",
  searchBox = true,
  empty,
}: {
  label: string;
  items: CatalogItem[];
  surface?: Surface;
  searchBox?: boolean;
  empty?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [wantedPage, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (!q) return true;
      return [item.title, item.summary, item.organiser, item.category]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [items, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(wantedPage, pages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      <div className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3", searchBox ? "" : "mt-2")}>
        {searchBox ? (
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search this list"
              aria-label={`Search ${label}`}
              className="h-11 rounded-full bg-card pl-11 lg:h-11"
            />
          </div>
        ) : null}
        {filtered.length > 0 ? (
          <p role="status" className="text-sm text-muted-foreground">
            {filtered.length === 1 ? "1 result" : `${filtered.length} results`}
          </p>
        ) : null}
      </div>

      {visible.length === 0 ? (
        <div className="mt-6">
          {items.length === 0 ? (
            (empty ?? <EmptyState title="Nothing here yet" note="New listings appear here as soon as they are published." />)
          ) : (
            <EmptyState
              title={`Nothing matches “${query.trim()}”`}
              note="Check the spelling or try a shorter word."
              action={
                <Button type="button" variant="outline" className="h-11" onClick={() => setQuery("")}>
                  Clear search
                </Button>
              }
            />
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:gap-5 xl:grid-cols-2">
          {visible.map((item) => (
            <OpportunityCard key={item.id} item={item} surface={surface} />
          ))}
        </div>
      )}

      {pages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-4">
          <Button type="button" variant="outline" className="h-11" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {pages}
          </span>
          <Button type="button" variant="outline" className="h-11" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}
