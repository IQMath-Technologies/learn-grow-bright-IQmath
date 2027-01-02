import { Trophy } from "lucide-react";
import type { ReactNode } from "react";

import { BackLink } from "@/components/common/BackLink";
import { artForCompetition } from "@/components/platform/CompetitionCard";
import { DaysLeft } from "@/components/platform/DaysLeft";
import { Moment, useTimeZone } from "@/components/platform/Moment";
import { PlainText } from "@/components/platform/PlainText";
import { SectionTabs } from "@/components/platform/SectionTabs";
import { OutcomeBadge, PhaseBadge } from "@/components/platform/status";
import { finishFor } from "@/lib/finishes";
import { teamSizeLabel } from "@/lib/platform/moments";
import { competitionKindLabels, competitionModeLabels, roundKindLabels, type CompetitionView, type PublicCompetitionView } from "@/lib/platform/types";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

function eligibility(competition: CompetitionView) {
  const { eligibleOccupation, minGraduationYear: min, maxGraduationYear: max } = competition;
  const who = { anyone: "Students and working professionals", student: "Students only", professional: "Working professionals only" }[
    eligibleOccupation
  ];
  const lines = [who, `Age ${siteConfig.minimumAge} or older`];
  if (min !== null && max !== null) lines.push(min === max ? `Graduating in ${min}` : `Graduating between ${min} and ${max}`);
  else if (min !== null) lines.push(`Graduating in ${min} or later`);
  else if (max !== null) lines.push(`Graduating in ${max} or earlier`);
  return lines;
}

const DAY_PARTS = { day: "numeric", month: "short" } as const;

/** The round's date as a small calendar leaf. */
function DateLeaf({ at }: { at: string }) {
  const timeZone = useTimeZone();
  const parts = new Intl.DateTimeFormat("en-IN", { ...DAY_PARTS, timeZone }).formatToParts(new Date(at));
  const find = (type: string) => parts.find((part) => part.type === type)?.value;
  return (
    <span className="flex size-14 flex-col items-center justify-center rounded-xl border border-border bg-card leading-tight" aria-hidden="true">
      <span className="text-lg font-semibold text-navy">{find("day")}</span>
      <span className="text-xs text-muted-foreground">{find("month")}</span>
    </span>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-[calc(var(--top-bar,0px)+4.5rem)]">
      <h2 className="text-2xl font-semibold text-balance text-navy">{title}</h2>
      <div className="mt-3 max-w-[40rem]">{children}</div>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium text-navy">{children}</dd>
    </div>
  );
}

interface TimelineEntry {
  key: string;
  at: string | null;
  title: string;
  detail?: ReactNode;
}

/** Everything with a date in one list, earliest first. Rounds without a date come last, in their own order. */
function timelineOf({ registrationOpensAt, registrationClosesAt, startsAt, endsAt, rounds }: CompetitionView) {
  const entries: TimelineEntry[] = rounds.map((round, index) => ({
    key: round.id,
    at: round.startsAt ?? round.endsAt,
    title: round.title,
    detail: (
      <>
        <p className="text-sm text-muted-foreground">
          Round {index + 1}, {roundKindLabels[round.kind].toLowerCase()}
        </p>
        {round.startsAt ? (
          <p className="mt-1 text-sm text-navy">
            Starts <Moment at={round.startsAt} />
          </p>
        ) : null}
        {round.endsAt ? (
          <p className="text-sm text-navy">
            Ends <Moment at={round.endsAt} />
          </p>
        ) : null}
        {round.instructions ? <PlainText text={round.instructions} className="mt-2" /> : null}
      </>
    ),
  }));
  const add = (key: string, at: string | null, title: string) => {
    if (at) entries.push({ key, at, title, detail: <p className="text-sm text-muted-foreground"><Moment at={at} /></p> });
  };
  add("opens", registrationOpensAt, "Registration opens");
  add("closes", registrationClosesAt, "Registration closes");
  // The rounds already say these when the first one starts, or the last one ends, at the same moment.
  if (!rounds.some((round) => round.startsAt === startsAt)) add("starts", startsAt, "Competition starts");
  if (!rounds.some((round) => round.endsAt === endsAt)) add("ends", endsAt, "Competition ends");
  const time = (entry: TimelineEntry) => (entry.at ? Date.parse(entry.at) : Number.POSITIVE_INFINITY);
  return entries.toSorted((a, b) => (time(a) === time(b) ? 0 : time(a) - time(b)));
}

function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="divide-y divide-border">
      {entries.map((entry) => (
        <li key={entry.key} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 py-4 first:pt-1 last:pb-0">
          {entry.at ? (
            <DateLeaf at={entry.at} />
          ) : (
            <span className="flex size-14 items-center justify-center rounded-xl border border-border text-center text-xs text-muted-foreground">
              No date
            </span>
          )}
          <div className="self-center">
            <h3 className="font-semibold text-navy">{entry.title}</h3>
            {entry.detail}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** What it is called and who runs it: on the colour of its kind, or under the organiser's own banner. */
function Header({ competition }: { competition: CompetitionView }) {
  const { bannerUrl, kind, phase } = competition;
  const art = artForCompetition(kind);
  return (
    <header className={cn("min-w-0", bannerUrl ? "" : cn("flex items-center justify-between gap-6 rounded-3xl px-5 lg:px-8", finishFor(art, "strong")))}>
      {bannerUrl ? <img src={bannerUrl} alt="" className="aspect-[3/1] w-full rounded-3xl object-cover" /> : null}
      <div className={cn("min-w-0", bannerUrl ? "mt-6" : "py-8 lg:py-10")}>
        <div className="flex flex-wrap items-center gap-2 text-sm text-navy">
          <PhaseBadge phase={phase} />
          {competitionKindLabels[kind]}
        </div>
        <h1 className="mt-3 text-3xl font-semibold text-balance wrap-anywhere text-navy lg:text-4xl">{competition.title || "Untitled"}</h1>
        <p className="mt-1 text-navy/80">
          By{" "}
          {competition.organisationWebsite ? (
            <a href={competition.organisationWebsite} target="_blank" rel="noopener noreferrer nofollow" className="text-navy underline">
              {competition.organisationName}
            </a>
          ) : (
            competition.organisationName
          )}
        </p>
        {competition.summary ? <p className="mt-3 max-w-[36rem] text-pretty text-navy">{competition.summary}</p> : null}
      </div>
      {bannerUrl ? null : <img src={art} alt="" width={600} height={600} className="hidden size-40 shrink-0 object-contain sm:block lg:size-48" />}
    </header>
  );
}

/**
 * The public page of a competition. The organiser's preview and the admin review show the same thing.
 * `bar` is the main button again for phones, where it stays at the bottom of the screen.
 */
export function CompetitionDetails({
  competition,
  standing = null,
  action,
  back,
  bar,
}: {
  competition: CompetitionView;
  standing?: Pick<PublicCompetitionView, "registeredCount" | "winners"> | null;
  action: ReactNode;
  back?: { href: string; label: string };
  bar?: ReactNode;
}) {
  const { registrationClosesAt, phase } = competition;
  const winners = standing?.winners ?? [];
  const timeline = timelineOf(competition);
  const [firstPrize] = competition.prizes;
  const hasContact = Boolean(competition.contactEmail || competition.contactPhone);
  const parts = [
    { id: "results", label: "Results", shown: winners.length > 0 },
    { id: "eligibility", label: "Who can enter", shown: true },
    { id: "dates", label: "Dates", shown: timeline.length > 0 },
    // Many organisers paste the summary here too, and the top of the page already shows it.
    { id: "about", label: "Details", shown: Boolean(competition.description) && competition.description.trim() !== competition.summary.trim() },
    { id: "prizes", label: "Prizes", shown: competition.prizes.length > 0 },
    { id: "rules", label: "Rules", shown: Boolean(competition.rules) },
    { id: "contact", label: "Contact", shown: hasContact },
  ].filter((part) => part.shown);
  const shown = (id: string) => parts.some((part) => part.id === id);

  return (
    <article>
      <SectionTabs parts={parts} />
      <div className="container-page pt-2 pb-12 lg:pt-4">
        {back ? (
          <BackLink {...back} />
        ) : null}
        <div className="mt-2 grid gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-10">
          <Header competition={competition} />

          <aside className="h-fit rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-[calc(var(--top-bar,0px)+4rem)] lg:row-span-2 lg:p-6">
            {phase === "open" && registrationClosesAt ? (
              <p className="mb-4 text-xl font-semibold text-navy">
                <DaysLeft until={registrationClosesAt} />
              </p>
            ) : null}
            <dl className="space-y-2 text-sm">
              {registrationClosesAt ? (
                <Fact label={phase === "open" || phase === "opening_soon" ? "Register by" : "Registration closed"}>
                  <Moment at={registrationClosesAt} />
                </Fact>
              ) : null}
              <Fact label="Team size">{teamSizeLabel(competition.minTeamSize, competition.maxTeamSize)}</Fact>
              {firstPrize ? <Fact label={firstPrize.place}>{firstPrize.detail}</Fact> : null}
              <Fact label="Where">
                {competitionModeLabels[competition.mode]}
                {competition.venue ? `, ${competition.venue}` : ""}
              </Fact>
              <Fact label="Entry">Free</Fact>
              {standing && standing.registeredCount > 0 ? (
                <Fact label="Registered">
                  {standing.registeredCount} {standing.registeredCount === 1 ? "person" : "people"}
                </Fact>
              ) : null}
            </dl>
            {action ? <div className="mt-5">{action}</div> : null}
          </aside>

          <div className="min-w-0 space-y-8 lg:space-y-12">
            {shown("results") ? (
              <Section id="results" title="Results">
                <ul className="divide-y divide-border">
                  {winners.map((winner) => (
                    <li key={winner.id} className="flex flex-wrap items-center gap-3 py-3">
                      <OutcomeBadge outcome={winner.outcome} />
                      <span className="font-semibold text-navy">{winner.name}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
            <Section id="eligibility" title="Who can enter">
              <ul className="flex flex-wrap gap-2">
                {eligibility(competition).map((line) => (
                  <li key={line} className="rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-navy">
                    {line}
                  </li>
                ))}
              </ul>
              {competition.eligibilityNote ? <PlainText text={competition.eligibilityNote} className="mt-3" /> : null}
            </Section>
            {shown("dates") ? (
              <Section id="dates" title="Dates and rounds">
                <Timeline entries={timeline} />
              </Section>
            ) : null}
            {shown("about") ? (
              <Section id="about" title="All you need to know">
                <PlainText text={competition.description} />
              </Section>
            ) : null}
            {shown("prizes") ? (
              <Section id="prizes" title="Prizes">
                <dl className="divide-y divide-border">
                  {competition.prizes.map((prize) => (
                    <div key={`${prize.place}-${prize.detail}`} className="flex items-start gap-3 py-4 first:pt-1 last:pb-0">
                      <Trophy className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <div className="min-w-0">
                        <dt className="font-semibold text-navy">{prize.place}</dt>
                        <dd>{prize.detail}</dd>
                      </div>
                    </div>
                  ))}
                </dl>
              </Section>
            ) : null}
            {shown("rules") ? (
              <Section id="rules" title="Rules">
                <PlainText text={competition.rules} />
              </Section>
            ) : null}
            {shown("contact") ? (
              <Section id="contact" title="Contact the organiser">
                {competition.contactName ? <p className="font-semibold text-navy">{competition.contactName}</p> : null}
                {competition.contactEmail ? (
                  <a href={`mailto:${competition.contactEmail}`} className="inline-flex min-h-11 items-center break-all text-navy underline underline-offset-4">
                    {competition.contactEmail}
                  </a>
                ) : null}
                {competition.contactPhone ? <p>{competition.contactPhone}</p> : null}
              </Section>
            ) : null}
          </div>
        </div>
      </div>
      {bar ? (
        <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-20 border-t border-border bg-card px-5 py-3 lg:hidden">{bar}</div>
      ) : null}
    </article>
  );
}
