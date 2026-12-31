import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/app/EmptyState";
import { PageTitle } from "@/components/common/PageTitle";
import { ListPlaceholder } from "@/components/common/Placeholders";
import { ToggleChips } from "@/components/common/ToggleChips";
import { EventCard } from "@/components/events/EventCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Surface } from "@/lib/app-path";
import { kindPaths } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { eventGuideFor } from "@/lib/event-guide";
import { artForHref } from "@/lib/item-images";
import { eventPhase, eventTabLabels, type EventKind } from "@/lib/event-kinds";
import { pricesPublic } from "@/lib/plans";

const PAGE_SIZE = 6;

export function EventListing({
  kind,
  title,
  description,
  surface = "public",
}: {
  kind: EventKind;
  title: string;
  description: string;
  surface?: Surface;
}) {
  const { items, ready, content } = useCatalog();
  const listings = items.filter((item) => item.kind === kind);
  const sectionPath = kindPaths[kind];
  const tabs = eventTabLabels(kind);
  const [tab, setTab] = useState<(typeof tabs)[number]>(
    kind === "workshop" ? "Upcoming" : (tabs[1] ?? "Active"),
  );
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [mode, setMode] = useState("all");
  const [fee, setFee] = useState("all");
  const [sort, setSort] = useState("soonest");
  const [page, setPage] = useState(1);

  const categories = [...new Set(listings.map((item) => item.category))];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const phase =
      tab === "Ongoing" || tab === "Active"
        ? "active"
        : tab === "Completed"
          ? "completed"
          : "upcoming";
    const next = listings.filter((item) => {
      const guide = eventGuideFor(item.slug, item, content.eventGuides);
      const matchesQuery =
        !q ||
        [item.title, item.summary, item.organiser, item.category, guide.people[0]?.name ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q);
      const matchesTab = eventPhase(item) === phase;
      const matchesCategory = category === "all" || item.category === category;
      const matchesMode = mode === "all" || item.mode === mode;
      const matchesFee =
        fee === "all" || (fee === "free" ? item.priceInr === 0 : item.priceInr > 0);
      return matchesQuery && matchesTab && matchesCategory && matchesMode && matchesFee;
    });
    return next.toSorted((left, right) => {
      if (sort === "deadline") {
        return (eventGuideFor(left.slug, left, content.eventGuides).deadline || "").localeCompare(
          eventGuideFor(right.slug, right, content.eventGuides).deadline || "",
        );
      }
      if (sort === "fee") return left.priceInr - right.priceInr;
      return (left.startsOn ?? "").localeCompare(right.startsOn ?? "");
    });
  }, [category, content.eventGuides, fee, listings, mode, query, sort, tab]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!ready) {
    return <ListPlaceholder />;
  }

  return (
    <div className="pb-12">
      <PageTitle title={title} description={description} art={artForHref(sectionPath)} />
      <div className="container-page pt-6 lg:pt-8">
        <ToggleChips
          label="Show"
          options={tabs.map((entry) => ({ value: entry, label: entry }))}
          value={tab}
          onChange={(entry) => {
            setTab(entry);
            setPage(1);
          }}
        />
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))]">
          <div className="relative col-span-2 lg:col-span-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              className="h-11 rounded-full bg-card pl-11 lg:h-11"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder={`Search ${title}`}
              aria-label={`Search ${title}`}
            />
          </div>
          <select
            className="h-11 w-full min-w-0 rounded-full border border-input bg-card px-4 text-base lg:text-sm"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Category"
          >
            <option value="all">All categories</option>
            {categories.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
          <select
            className="h-11 w-full min-w-0 rounded-full border border-input bg-card px-4 text-base lg:text-sm"
            value={mode}
            onChange={(event) => setMode(event.target.value)}
            aria-label="Mode"
          >
            <option value="all">All modes</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
            <option value="hybrid">Hybrid</option>
          </select>
          {pricesPublic ? (
            <select
              className="h-11 w-full min-w-0 rounded-full border border-input bg-card px-4 text-base lg:text-sm"
              value={fee}
              onChange={(event) => setFee(event.target.value)}
              aria-label="Fee"
            >
              <option value="all">Free and paid</option>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
          ) : null}
          <select
            className="h-11 w-full min-w-0 rounded-full border border-input bg-card px-4 text-base lg:text-sm"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="Sort"
          >
            <option value="soonest">Soonest first</option>
            <option value="deadline">Deadline</option>
            {pricesPublic ? <option value="fee">Fee</option> : null}
          </select>
        </div>
        {visible.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title={listings.length === 0 ? "Nothing published yet" : "No events in this view"}
              note={
                listings.length === 0
                  ? "New events appear here after an admin publishes them."
                  : "Try another tab, search or filter."
              }
            />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:gap-5">
            {visible.map((item) => (
              <EventCard key={item.id} item={item} surface={surface} />
            ))}
          </div>
        )}
        {pages > 1 ? (
          <div className="mt-8 flex items-center justify-center gap-4">
            <Button
              type="button"
              variant="outline"
              className="h-11 lg:h-11"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {pages}
            </span>
            <Button
              type="button"
              variant="outline"
              className="h-11 lg:h-11"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
