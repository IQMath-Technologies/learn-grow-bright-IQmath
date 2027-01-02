import { useRouterState } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/app/EmptyState";
import { ListingActionButton } from "@/components/app/ListingActionButton";
import { AppLink } from "@/components/common/AppLink";
import { PageTitle } from "@/components/common/PageTitle";
import { ListPlaceholder } from "@/components/common/Placeholders";
import { ToggleChips } from "@/components/common/ToggleChips";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listingHref } from "@/lib/app-path";
import { useCatalog } from "@/lib/catalog-context";
import { kindPaths, type CatalogItem, type ListingKind } from "@/lib/catalog";
import { hiringTrack } from "@/lib/hiring-data";
import { hiringRoundQuestions } from "@/lib/hiring-questions";
import { artForHref, imageForItem } from "@/lib/item-images";

export function PracticeCatalog({
  kind,
  title,
  description,
}: {
  kind: ListingKind;
  title: string;
  description: string;
}) {
  const { items, content, ready } = useCatalog();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"skills" | "topics">("skills");
  const listings = items.filter((item) => item.kind === kind);
  const showTabs = kind === "skill-topic";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings.filter((item) => {
      if (!q) return true;
      return [item.title, item.summary, item.category].join(" ").toLowerCase().includes(q);
    });
  }, [listings, query]);

  const topicGroups = useMemo(() => {
    const groups = new Map<string, CatalogItem[]>();
    for (const item of filtered) {
      const current = groups.get(item.category) ?? [];
      current.push(item);
      groups.set(item.category, current);
    }
    return [...groups.entries()];
  }, [filtered]);

  if (!ready) {
    return <ListPlaceholder />;
  }

  const questionCount = (item: CatalogItem) => {
    if (item.kind === "mock-test") return content.tests[item.slug]?.questions.length ?? 0;
    if (item.kind === "hiring-track") {
      return (
        hiringTrack(item.slug)
          ?.rounds.filter((round) => round.kind === "test")
          .reduce((sum, round) => sum + hiringRoundQuestions(item.slug, round.id).length, 0) ?? 0
      );
    }
    return content.skills[item.slug]?.length ?? 0;
  };

  return (
    <div className="pb-12">
      <PageTitle
        title={title}
        description={description}
        art={artForHref(kindPaths[kind])}
      />
      <div className="container-page pt-6 lg:pt-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {showTabs ? (
            <ToggleChips
              label="Group by"
              options={[
                { value: "skills", label: "Skills" },
                { value: "topics", label: "Topics" },
              ]}
              value={tab}
              onChange={setTab}
            />
          ) : null}
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={kind === "skill-topic" ? "Search skills" : `Search ${title}`}
              aria-label={`Search ${title}`}
              className="h-11 rounded-full bg-card pl-11 lg:h-11"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title={listings.length === 0 ? "Nothing here yet" : `Nothing matches “${query.trim()}”`}
              note={
                listings.length === 0
                  ? "New practice sets appear here as soon as they are published."
                  : "Check the spelling or try a shorter word."
              }
              action={
                listings.length === 0 ? null : (
                  <Button type="button" variant="outline" className="h-11" onClick={() => setQuery("")}>
                    Clear search
                  </Button>
                )
              }
            />
          </div>
        ) : tab === "topics" && showTabs ? (
          <div className="mt-6 space-y-8 lg:space-y-12">
            {topicGroups.map(([group, groupItems]) => (
              <section key={group}>
                <h2 className="text-2xl font-semibold text-navy">{group}</h2>
                <div className="mt-4 grid gap-4 lg:gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {groupItems.map((item) => (
                    <PracticeCard key={item.id} item={item} count={questionCount(item)} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="mt-6 grid gap-4 lg:gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <PracticeCard key={item.id} item={item} count={questionCount(item)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PracticeCard({ item, count }: { item: CatalogItem; count: number }) {
  const surface = useRouterState({ select: (state) => (state.location.pathname.startsWith("/dashboard") ? "app" : "public") });
  return (
    <article className="card-hover relative flex h-full flex-col rounded-2xl bg-primary-soft p-2">
      <div className="overflow-hidden rounded-md">
        <img src={imageForItem(item)} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
      </div>
      <div className="flex-1 p-3 pt-4">
        <h3 className="text-lg leading-snug font-semibold text-navy">
          <AppLink href={listingHref(item, surface)} className="after:absolute after:inset-0 after:rounded-2xl hover:underline">
            {item.title}
          </AppLink>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.summary}</p>
      </div>
      <div className="flex items-center justify-between gap-3 p-3">
        <p className="text-sm text-muted-foreground">{count} questions</p>
        <div className="relative z-10">
          <ListingActionButton item={item} />
        </div>
      </div>
    </article>
  );
}
