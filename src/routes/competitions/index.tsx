import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { AppLink } from "@/components/common/AppLink";
import { CompetitionCard, artForCompetition } from "@/components/platform/CompetitionCard";
import { selectClass } from "@/components/platform/Field";
import { GetReady } from "@/components/platform/GetReady";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loaded } from "@/lib/platform/guards";
import { listCompetitionsFn } from "@/lib/platform/platform.functions";
import {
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

const kindTitles: Record<(typeof competitionKinds)[number], string> = {
  hackathon: "Hackathons",
  coding: "Coding contests",
  case: "Case competitions",
  quiz: "Quizzes",
  design: "Design contests",
  other: "Other contests",
};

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

  const title = kind ? kindTitles[kind] : "Competitions";
  const chips = [undefined, ...competitionKinds];

  return (
    <div className="container-page grid gap-6 py-5 lg:py-7 xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-8">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">{title}</h1>
        <p className="mt-1 text-muted-foreground">
          From colleges, companies and clubs. Our team checks every listing before it goes public.
        </p>

        <nav aria-label="Type" className="chip-row mt-5">
          {chips.map((value) => (
            <AppLink
              key={value ?? "all"}
              href={listHref({ ...current, kind: value })}
              aria-current={kind === value ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-semibold whitespace-nowrap",
                kind === value
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border text-navy hover:bg-muted",
              )}
            >
              <img
                src={artForCompetition(value ?? "other")}
                alt=""
                width={600}
                height={600}
                className="size-7 object-contain"
              />
              {value ? kindTitles[value] : "All types"}
            </AppLink>
          ))}
        </nav>

        <form
          key={query}
          className="mt-3 flex gap-2 lg:hidden"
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
            className="rounded-full bg-card px-4"
          />
          <Button type="submit" className="rounded-full">
            Search
          </Button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {filters.map((filter) => (
            <AppLink
              key={filter.value}
              href={listHref({ ...current, show: filter.value })}
              aria-current={show === filter.value ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium lg:min-h-9",
                show === filter.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-foreground hover:bg-muted",
              )}
            >
              {filter.label}
            </AppLink>
          ))}
          <select
            aria-label="Where"
            className={cn(selectClass, "w-auto rounded-full bg-card px-4 text-sm lg:h-9")}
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
          <p className="ml-auto text-sm text-muted-foreground">
            {total} {total === 1 ? "result" : "results"}
          </p>
        </div>
        {query ? (
          <p className="mt-3 text-sm">
            Results for “{query}”.{" "}
            <AppLink href={listHref({ ...current, query: "" })} className="font-semibold text-primary underline">
              Clear search
            </AppLink>
          </p>
        ) : null}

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
          <ul className="mt-5 space-y-4">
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

      <aside className="space-y-4 xl:sticky xl:top-20 xl:h-fit">
        <section className="rounded-2xl bg-primary-soft p-4">
          <h2 className="font-bold text-navy">Running one yourself?</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            List it for free. Take registrations, read submissions and publish results here.
          </p>
          <Button asChild className="mt-3 rounded-full">
            <AppLink href="/host">Host a competition</AppLink>
          </Button>
        </section>
        <GetReady />
      </aside>
    </div>
  );
}
