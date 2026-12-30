import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { SectionHeading } from "@/components/common/SectionHeading";
import { CatalogRows } from "@/components/home/CatalogRows";
import { CategoryTiles } from "@/components/home/CategoryTiles";
import { HomeRow } from "@/components/home/HomeRow";
import { CompetitionPoster, CompetitionTile } from "@/components/platform/CompetitionCard";
import { Button } from "@/components/ui/button";
import { loaded } from "@/lib/platform/guards";
import { listCompetitionsFn } from "@/lib/platform/platform.functions";
import { siteConfig } from "@/lib/site-config";

const title = `${siteConfig.legalName} | ${siteConfig.tagline}`;
const description = "Courses, mock tests, coding practice, hackathons and competitions in one place. Enter a competition or host your own.";

export const Route = createFileRoute("/")({
  loader: async () => loaded(await listCompetitionsFn({ data: { query: "", show: "open", page: 1, pageSize: 24 } })),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
    ],
  }),
  component: HomePage,
});

const entering = [
  ["Register", "One account and one profile. Your details fill themselves in the next time."],
  ["Bring your team", "Send teammates a link. You see who has joined and how many you still need."],
  ["Submit and follow", "Deadlines, submissions and results for every round stay on one page."],
];

const hosting = [
  ["Describe it", "Dates, eligibility, team size, rounds and prizes. Save a draft and come back to it."],
  ["We check it", "Our team verifies your organisation and the listing before it goes public."],
  ["Run it", "Export registrations, read submissions, choose who goes through and publish results."],
];

function HomePage() {
  const { items } = Route.useLoaderData();
  const hackathons = items.filter((card) => card.kind === "hackathon");
  const contests = items.filter((card) => card.kind !== "hackathon");
  return (
    <>
      <section className="container-page pt-6 lg:pt-9">
        <h1 className="max-w-3xl text-3xl leading-tight font-extrabold text-balance text-navy sm:text-4xl lg:text-5xl">
          Learn it, practise it, then go and compete.
        </h1>
        <p className="mt-3 max-w-2xl text-pretty text-muted-foreground lg:text-lg">
          Hackathons and contests from colleges, companies and clubs, next to the courses and practice that get you ready.
        </p>
        <div className="mt-6 lg:mt-8">
          <CategoryTiles />
        </div>
      </section>

      {items.length > 0 ? (
        <HomeRow title="Featured" subtitle="Closing soonest. Register before the date runs out." href="/competitions">
          {items.slice(0, 8).map((card) => (
            <li key={card.slug}>
              <CompetitionPoster card={card} />
            </li>
          ))}
        </HomeRow>
      ) : (
        <section className="container-page mt-10">
          <p className="rounded-2xl border border-dashed border-border px-5 py-10 text-center text-muted-foreground">
            No competition is open right now. New ones appear here as soon as they are published.
          </p>
        </section>
      )}

      {contests.length > 0 ? (
        <HomeRow title="Competitions" subtitle="Quizzes, case studies, coding and design contests." href="/competitions">
          {contests.map((card) => (
            <li key={card.slug}>
              <CompetitionTile card={card} />
            </li>
          ))}
        </HomeRow>
      ) : null}
      {hackathons.length > 0 ? (
        <HomeRow title="Hackathons" subtitle="Bring a team and build something." href="/competitions?kind=hackathon">
          {hackathons.map((card) => (
            <li key={card.slug}>
              <CompetitionTile card={card} />
            </li>
          ))}
        </HomeRow>
      ) : null}

      <CatalogRows />

      <section className="container-page mt-10 lg:mt-14">
        <SectionHeading title="How it works" subtitle="Whether you are entering or running one." />
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <Steps title="Entering a competition" steps={entering} href="/competitions" action="Find a competition" />
          <Steps title="Hosting your own" steps={hosting} href="/host" action="Host a competition" />
        </div>
      </section>
    </>
  );
}

function Steps({ title, steps, href, action }: { title: string; steps: string[][]; href: string; action: string }) {
  return (
    <div className="flex flex-col rounded-2xl bg-primary-soft p-5 lg:p-7">
      <h3 className="text-xl font-bold text-navy">{title}</h3>
      <ol className="mt-4 mb-6 space-y-4">
        {steps.map(([name, text], index) => (
          <li key={name} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{index + 1}</span>
            <div>
              <h4 className="font-bold text-navy">{name}</h4>
              <p className="text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Button asChild size="lg" className="mt-auto self-start rounded-full">
        <AppLink href={href}>{action}</AppLink>
      </Button>
    </div>
  );
}
