import { useMemo, useState } from "react";

import { EmptyState } from "@/components/app/EmptyState";
import { EventCard } from "@/components/events/EventCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Surface } from "@/lib/app-path";
import { useCatalog } from "@/lib/catalog-context";
import { eventGuideFor } from "@/lib/event-guide";
import { eventPhase, eventTabLabels, type EventKind } from "@/lib/event-kinds";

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
  const tabs = eventTabLabels(kind);
  const [tab, setTab] = useState<(typeof tabs)[number]>(kind === "workshop" ? "Upcoming" : (tabs[1] ?? "Active"));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [mode, setMode] = useState("all");
  const [fee, setFee] = useState("all");
  const [sort, setSort] = useState("soonest");
  const [page, setPage] = useState(1);

  const categories = [...new Set(listings.map((item) => item.category))];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const phase = tab === "Ongoing" || tab === "Active" ? "active" : tab === "Completed" ? "completed" : "upcoming";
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
      const matchesFee = fee === "all" || (fee === "free" ? item.priceInr === 0 : item.priceInr > 0);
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
    return <p className="container-page py-8 text-sm text-muted-foreground">Loading events…</p>;
  }

  return (
    <div className="bg-card pb-4 lg:bg-background">
      <div className="container-page py-3">
        <h1 className="font-display text-2xl font-extrabold text-navy sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {tabs.map((entry) => (
            <button
              key={entry}
              type="button"
              className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                tab === entry ? "bg-primary text-primary-foreground" : "border border-border"
              }`}
              onClick={() => {
                setTab(entry);
                setPage(1);
              }}
            >
              {entry}
            </button>
          ))}
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder={`Search ${title}`}
            aria-label={`Search ${title}`}
          />
          <select className="h-11 rounded-md border border-input px-2 text-sm" value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Category">
            <option value="all">All categories</option>
            {categories.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
          <select className="h-11 rounded-md border border-input px-2 text-sm" value={mode} onChange={(event) => setMode(event.target.value)} aria-label="Mode">
            <option value="all">All modes</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
            <option value="hybrid">Hybrid</option>
          </select>
          <select className="h-11 rounded-md border border-input px-2 text-sm" value={fee} onChange={(event) => setFee(event.target.value)} aria-label="Fee">
            <option value="all">Free and paid</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
          <select className="h-11 rounded-md border border-input px-2 text-sm" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort">
            <option value="soonest">Soonest first</option>
            <option value="deadline">Deadline</option>
            <option value="fee">Fee</option>
          </select>
        </div>
        {visible.length === 0 ? (
          <div className="mt-4">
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
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {visible.map((item) => (
              <EventCard key={item.id} item={item} surface={surface} />
            ))}
          </div>
        )}
        <div className="mt-4 flex items-center justify-center gap-3">
          <Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {pages}
          </span>
          <Button type="button" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
