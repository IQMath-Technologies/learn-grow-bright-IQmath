import { createFileRoute } from "@tanstack/react-router";

import { EmptyState } from "@/components/app/EmptyState";
import { ListingResults } from "@/components/app/ListingPage";
import { AppLink } from "@/components/common/AppLink";
import { PageTitle } from "@/components/common/PageTitle";
import { SampleLabel } from "@/components/common/SampleLabel";
import { SectionHeading } from "@/components/common/SectionHeading";
import { CompetitionCard } from "@/components/platform/CompetitionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCatalog } from "@/lib/catalog-context";
import { loaded } from "@/lib/platform/guards";
import { listCompetitionsFn } from "@/lib/platform/platform.functions";
import { isSamplePath } from "@/lib/site-config";

const COMPETITIONS_SHOWN = 4;

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  loaderDeps: ({ search }) => ({ query: search.q.trim().slice(0, 100) }),
  loader: async ({ deps: { query } }) =>
    loaded(
      await listCompetitionsFn({
        data: { query, show: query ? "all" : "open", page: 1, pageSize: COMPETITIONS_SHOWN },
      }),
    ),
  head: () => ({ meta: [{ title: "Search | IQmath Technologies" }] }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const competitions = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const { items } = useCatalog();
  const query = q.trim().toLowerCase();
  const results = query
    ? items.filter((item) =>
        [item.title, item.summary, item.category, item.organiser, ...item.tags]
          .join(" ")
          .toLowerCase()
          .includes(query),
      )
    : items;
  return (
    <div className="pb-12">
      <PageTitle
        title={q ? `Results for “${q}”` : "Search"}
        description="Competitions, courses, tests, mentors and articles in one place."
      />
      <div className="container-page pt-6">
        <form
          key={`form-${q}`}
          role="search"
          className="mb-4 flex gap-2 lg:hidden"
          onSubmit={(event) => {
            event.preventDefault();
            const typed = new FormData(event.currentTarget).get("q");
            void navigate({ search: { q: typeof typed === "string" ? typed.trim() : "" } });
          }}
        >
          <Input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={100}
            aria-label="Search"
            placeholder="What are you looking for?"
            className="rounded-full bg-card px-5"
          />
          <Button type="submit">Search</Button>
        </form>
        {competitions.items.length > 0 ? (
          <section className="mb-8 lg:mb-12">
            <SectionHeading
              title="Competitions"
              action={
                competitions.total > COMPETITIONS_SHOWN ? (
                  <Button asChild variant="outline" className="h-11">
                    <AppLink
                      href={
                        q ? `/competitions?show=all&q=${encodeURIComponent(q)}` : "/competitions"
                      }
                    >
                      See all {competitions.total}
                    </AppLink>
                  </Button>
                ) : null
              }
            />
            <ul className="mt-4 grid gap-4 xl:grid-cols-2">
              {competitions.items.map((card) => (
                <li key={card.slug}>
                  <CompetitionCard card={card} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {results.length === 0 && competitions.items.length > 0 ? null : (
          <>
            {results.length > 0 ? (
              <SectionHeading
                title={
                  <>
                    Learn, practice and resources
                    {isSamplePath("/search") ? <SampleLabel /> : null}
                  </>
                }
              />
            ) : null}
            <ListingResults
              key={q}
              label="results"
              items={results}
              searchBox={false}
              empty={
                <EmptyState
                  title={`Nothing matches “${q}”`}
                  note="Check the spelling, try a shorter word, or look through everything we have."
                  action={
                    <Button asChild variant="outline" className="h-11">
                      <AppLink href="/explore">Explore everything</AppLink>
                    </Button>
                  }
                />
              }
            />
          </>
        )}
      </div>
    </div>
  );
}
