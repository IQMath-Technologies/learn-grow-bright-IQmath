import { createFileRoute } from "@tanstack/react-router";

import { EmptyState } from "@/components/app/EmptyState";
import { ListingResults } from "@/components/app/ListingPage";
import { AppLink } from "@/components/common/AppLink";
import { PageTitle } from "@/components/common/PageTitle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCatalog } from "@/lib/catalog-context";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  head: () => ({ meta: [{ title: "Search | IQmath Technologies" }] }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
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
      <PageTitle title={q ? `Results for “${q}”` : "Search"} description="Courses, tests, problems, mentors and articles in one list." />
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
          <Input type="search" name="q" defaultValue={q} maxLength={100} aria-label="Search" placeholder="What are you looking for?" className="rounded-full bg-card px-5" />
          <Button type="submit">Search</Button>
        </form>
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
      </div>
    </div>
  );
}
