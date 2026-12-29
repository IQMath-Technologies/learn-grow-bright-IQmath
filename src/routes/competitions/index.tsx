import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { AppLink } from "@/components/common/AppLink";
import { CompetitionCard } from "@/components/platform/CompetitionCard";
import { selectClass } from "@/components/platform/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loaded } from "@/lib/platform/guards";
import { listCompetitionsFn } from "@/lib/platform/platform.functions";
import {
  competitionKindLabels,
  competitionKinds,
  competitionModeLabels,
  competitionModes,
} from "@/lib/platform/types";
import { pageTitle } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

// Numbers in the address may arrive as text and anything may be typed there, so nothing is refused.
const searchSchema = z.object({
  q: z.coerce.string().catch("").optional(),
  show: z.enum(["open", "closed", "all"]).catch("open").optional(),
  kind: z.enum(competitionKinds).optional().catch(undefined),
  mode: z.enum(competitionModes).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1).optional(),
});

const filters = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All" },
] as const;

export const Route = createFileRoute("/competitions/")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({
    query: (search.q ?? "").trim().slice(0, 100),
    show: search.show ?? "open",
    kind: search.kind,
    mode: search.mode,
    page: search.page ?? 1,
  }),
  loader: async ({ deps }) => ({
    ...loaded(await listCompetitionsFn({ data: { ...deps, pageSize: PAGE_SIZE } })),
    ...deps,
  }),
  head: () => ({
    meta: [
      { title: pageTitle("Competitions and hackathons") },
      {
        name: "description",
        content:
          "Find hackathons, coding contests and competitions that are open for registration.",
      },
    ],
  }),
  component: CompetitionsPage,
});

interface Filter {
  query: string;
  show: string;
  kind?: string | undefined;
  mode?: string | undefined;
}

function listHref({ query, show, kind, mode }: Filter, page = 1) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (show !== "open") params.set("show", show);
  if (kind) params.set("kind", kind);
  if (mode) params.set("mode", mode);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text ? `/competitions?${text}` : "/competitions";
}

function CompetitionsPage() {
  const { items, total, query, show, kind, mode, page } = Route.useLoaderData();
  const current = { query, show, kind, mode };
  const navigate = Route.useNavigate();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="container-page py-6 lg:py-10">
      <h1 className="text-3xl font-extrabold text-navy">Competitions</h1>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <form
          key={query}
          className="flex w-full gap-2 sm:max-w-md"
          onSubmit={(event) => {
            event.preventDefault();
            const typed = new FormData(event.currentTarget).get("q");
            void navigate({
              href: listHref({ ...current, query: typeof typed === "string" ? typed.trim() : "" }),
            });
          }}
        >
          <Input
            type="search"
            name="q"
            defaultValue={query}
            maxLength={100}
            placeholder="Title or organiser"
            aria-label="Search competitions"
            className="bg-card"
          />
          <Button type="submit">Search</Button>
        </form>
        <nav aria-label="Show" className="flex rounded-full bg-secondary p-1">
          {filters.map((filter) => (
            <AppLink
              key={filter.value}
              href={listHref({ ...current, show: filter.value })}
              aria-current={show === filter.value ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold",
                show === filter.value ? "bg-card text-navy shadow-soft" : "text-muted-foreground",
              )}
            >
              {filter.label}
            </AppLink>
          ))}
        </nav>
        <select
          aria-label="Type"
          className={cn(selectClass, "w-auto bg-card")}
          value={kind ?? ""}
          onChange={(event) =>
            void navigate({ href: listHref({ ...current, kind: event.target.value }) })
          }
        >
          <option value="">All types</option>
          {competitionKinds.map((value) => (
            <option key={value} value={value}>
              {competitionKindLabels[value]}
            </option>
          ))}
        </select>
        <select
          aria-label="Where"
          className={cn(selectClass, "w-auto bg-card")}
          value={mode ?? ""}
          onChange={(event) =>
            void navigate({ href: listHref({ ...current, mode: event.target.value }) })
          }
        >
          <option value="">Anywhere</option>
          {competitionModes.map((value) => (
            <option key={value} value={value}>
              {competitionModeLabels[value]}
            </option>
          ))}
        </select>
      </div>

      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card px-5 py-12 text-center">
          <h2 className="text-lg font-bold text-navy">
            {query ? `Nothing matches “${query}”` : "Nothing here right now"}
          </h2>
          <p className="mt-2 text-muted-foreground">
            {show === "open"
              ? "Look at past competitions, or host one yourself."
              : "Try another search."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline">
              <AppLink href={listHref({ query: "", show: "all" })}>Show all</AppLink>
            </Button>
            <Button asChild>
              <AppLink href="/host">Host a competition</AppLink>
            </Button>
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((card) => (
            <li key={card.slug}>
              <CompetitionCard card={card} />
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4">
          {page > 1 ? (
            <Button asChild variant="outline">
              <AppLink href={listHref(current, page - 1)}>Previous</AppLink>
            </Button>
          ) : null}
          <span className="text-sm text-muted-foreground">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Button asChild variant="outline">
              <AppLink href={listHref(current, page + 1)}>Next</AppLink>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
