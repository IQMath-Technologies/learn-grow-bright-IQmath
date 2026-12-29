import { createFileRoute } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { CompetitionCard } from "@/components/platform/CompetitionCard";
import { Button } from "@/components/ui/button";
import { loaded } from "@/lib/platform/guards";
import { listCompetitionsFn } from "@/lib/platform/platform.functions";
import { siteConfig } from "@/lib/site-config";

const title = `${siteConfig.legalName} | ${siteConfig.tagline}`;
const description = "Find hackathons and competitions to enter, or run your own: registrations, teams, submissions and results in one place.";

export const Route = createFileRoute("/")({
  loader: async () => loaded(await listCompetitionsFn({ data: { query: "", show: "open", page: 1, pageSize: 6 } })),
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
  const { items, total } = Route.useLoaderData();
  return (
    <>
      <section className="bg-navy text-navy-foreground">
        <div className="container-page grid items-center gap-8 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
          <div>
            <h1 className="text-4xl leading-[1.05] font-extrabold text-balance sm:text-5xl lg:text-6xl">
              Enter competitions. <span className="text-brand-green">Or host your own.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-pretty text-navy-muted">
              Hackathons, coding contests, quizzes and case competitions from colleges, companies and clubs. Free to enter and free to host.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="brand" size="xl">
                <AppLink href="/competitions">Find a competition</AppLink>
              </Button>
              <Button asChild variant="onNavy" size="xl">
                <AppLink href="/host">Host a competition</AppLink>
              </Button>
            </div>
          </div>
          <img
            src="/home/section-hackathon.jpg"
            alt=""
            className="hidden aspect-[4/3] w-full rounded-3xl object-cover lg:block"
            fetchPriority="high"
          />
        </div>
      </section>

      <section className="container-page py-10 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-bold text-navy sm:text-3xl">Open for registration</h2>
          {total > items.length ? (
            <AppLink href="/competitions" className="inline-flex min-h-11 items-center font-semibold text-primary underline">
              See all {total}
            </AppLink>
          ) : null}
        </div>
        {items.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-border bg-card px-5 py-10 text-center text-muted-foreground">
            Nothing is open right now. New competitions appear here as soon as they are published.
          </p>
        ) : (
          <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((card) => (
              <li key={card.slug}>
                <CompetitionCard card={card} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-t border-border bg-card">
        <div className="container-page grid gap-10 py-10 lg:grid-cols-2 lg:gap-16 lg:py-14">
          <Steps title="If you are entering" steps={entering} />
          <Steps title="If you are hosting" steps={hosting} />
        </div>
      </section>
    </>
  );
}

function Steps({ title: heading, steps }: { title: string; steps: string[][] }) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-navy">{heading}</h2>
      <ol className="mt-5 space-y-5">
        {steps.map(([name, text], index) => (
          <li key={name} className="grid grid-cols-[2.5rem_minmax(0,1fr)]">
            <span className="font-display text-2xl leading-tight font-bold text-primary">{index + 1}</span>
            <div>
              <h3 className="font-bold text-navy">{name}</h3>
              <p className="mt-0.5 text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
