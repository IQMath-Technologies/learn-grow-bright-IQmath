import { createFileRoute } from "@tanstack/react-router";
import { CodeXml, LayoutGrid, Lightbulb, ListChecks, Palette, Rocket, Trophy, type LucideIcon } from "lucide-react";
import { z } from "zod";

import { EmptyState } from "@/components/app/EmptyState";
import { AppLink } from "@/components/common/AppLink";
import { ChipRow } from "@/components/common/ChipRow";
import { FinishIcon } from "@/components/common/FinishIcon";
import { PageTitle } from "@/components/common/PageTitle";
import { CompetitionCard, artForCompetition } from "@/components/platform/CompetitionCard";
import { selectClass } from "@/components/platform/Field";
import { CompeteLinks } from "@/components/platform/CompeteLinks";
import { GetReady } from "@/components/platform/GetReady";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loaded } from "@/lib/platform/guards";
import { listCompetitionsFn } from "@/lib/platform/platform.functions";
import {
  competitionKinds,
  competitionModeLabels,
  competitionModes,
  type CompetitionKind,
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

const kindIcons: Record<CompetitionKind, LucideIcon> = {
  hackathon: Rocket,
  coding: CodeXml,
  case: Lightbulb,
  quiz: ListChecks,
  design: Palette,
  other: Trophy,
};

const chipClass = (on: boolean) =>
  cn(
    "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap",
    on ? "bg-primary text-primary-foreground" : "bg-secondary text-navy hover:bg-accent",
  );

function CompetitionsPage() {
  const { items, total, query, show, kind, mode, page } = Route.useLoaderData();
  const current = { query, show, kind, mode };
  const navigate = Route.useNavigate();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const title = kind ? kindTitles[kind] : "Competitions";
  const chips = [undefined, ...competitionKinds];

  return (
    <div className="pb-12">
      <PageTitle
        title={title}
        description="From colleges, companies and clubs. Our team checks every listing before it goes public."
        art={artForCompetition(kind ?? "other")}
      />
      <div className="container-page grid gap-8 pt-6 lg:pt-8 xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-12">
      <div className="min-w-0">
        <CompeteLinks />
        <nav aria-label="Type">
          <ChipRow>
          {chips.map((value) => (
            <AppLink
              key={value ?? "all"}
              href={listHref({ ...current, kind: value })}
              aria-current={kind === value ? "page" : undefined}
              className={cn(chipClass(kind === value), "gap-2 pr-4 pl-2")}
            >
              <FinishIcon icon={value ? kindIcons[value] : LayoutGrid} art={value ? artForCompetition(value) : undefined} />
              {value ? kindTitles[value] : "All types"}
            </AppLink>
          ))}
          </ChipRow>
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
            className="h-11 rounded-full bg-card px-4"
          />
          <Button type="submit">
            Search
          </Button>
        </form>

        <ChipRow className="mt-4">
          {filters.map((filter) => (
            <AppLink
              key={filter.value}
              href={listHref({ ...current, show: filter.value })}
              aria-current={show === filter.value ? "page" : undefined}
              className={chipClass(show === filter.value)}
            >
              {filter.label}
            </AppLink>
          ))}
          <select
            aria-label="Where"
            className={cn(selectClass, "h-11 w-auto shrink-0 rounded-full border-transparent bg-secondary px-4 text-sm font-medium text-navy shadow-none lg:h-11")}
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
        </ChipRow>
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          {total} {total === 1 ? "result" : "results"}
          {query ? (
            <>
              {" "}
              for “{query}”.{" "}
              <AppLink href={listHref({ ...current, query: "" })} className="font-medium text-navy underline underline-offset-4">
                Clear search
              </AppLink>
            </>
          ) : null}
        </p>

        {items.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title={query ? `Nothing matches “${query}”` : "Nothing here right now"}
              note={show === "open" ? "Look at past competitions, or host one yourself." : "Try another search."}
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button asChild className="h-11">
                    <AppLink href={listHref({ query: "", show: "all" })}>Show all</AppLink>
                  </Button>
                  <Button asChild variant="outline" className="h-11">
                    <AppLink href="/host">Host a competition</AppLink>
                  </Button>
                </div>
              }
            />
          </div>
        ) : (
          <ul className="mt-4 space-y-4 lg:space-y-5">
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
              <Button asChild variant="outline" className="h-11">
                <AppLink href={listHref(current, page - 1)}>Previous</AppLink>
              </Button>
            ) : null}
            <span className="text-sm text-muted-foreground">
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Button asChild variant="outline" className="h-11">
                <AppLink href={listHref(current, page + 1)}>Next</AppLink>
              </Button>
            ) : null}
          </nav>
        ) : null}
      </div>

      <aside className="grid h-fit gap-4 sm:grid-cols-2 xl:sticky xl:top-20 xl:grid-cols-1">
        <section className="h-fit rounded-2xl bg-primary-soft p-5">
          <h2 className="font-semibold text-navy">Running one yourself?</h2>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            List it for free. Take registrations, read submissions and publish results here.
          </p>
          <Button asChild variant="outline" className="mt-4 h-11">
            <AppLink href="/host">Host a competition</AppLink>
          </Button>
        </section>
        <GetReady />
      </aside>
      </div>
    </div>
  );
}
