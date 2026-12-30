import { CalendarDays, MapPin, Ticket, Trophy, Users } from "lucide-react";
import type { ReactNode } from "react";

import { SectionHeading } from "@/components/common/SectionHeading";
import { artForCompetition } from "@/components/platform/CompetitionCard";
import { DaysLeft } from "@/components/platform/DaysLeft";
import { Moment, useTimeZone } from "@/components/platform/Moment";
import { PlainText } from "@/components/platform/PlainText";
import { SectionTabs } from "@/components/platform/SectionTabs";
import { OutcomeBadge, PhaseBadge } from "@/components/platform/status";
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
      <span className="text-lg font-bold text-navy">{find("day")}</span>
      <span className="text-xs text-muted-foreground">{find("month")}</span>
    </span>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-[calc(var(--top-bar,0px)+4rem)] rounded-2xl border border-border p-4 sm:p-6">
      <SectionHeading title={title} />
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium text-navy">{children}</dd>
    </div>
  );
}

/** The public page of a competition. The organiser's preview and the admin review show the same thing. */
export function CompetitionDetails({
  competition,
  standing = null,
  action,
}: {
  competition: CompetitionView;
  standing?: Pick<PublicCompetitionView, "registeredCount" | "winners"> | null;
  action: ReactNode;
}) {
  const { registrationOpensAt, registrationClosesAt, startsAt, endsAt, phase } = competition;
  const winners = standing?.winners ?? [];
  const hasDates = Boolean(registrationOpensAt || registrationClosesAt || startsAt || endsAt);
  const hasContact = Boolean(competition.contactEmail || competition.contactPhone);
  const parts = [
    { id: "results", label: "Results", shown: winners.length > 0 },
    { id: "eligibility", label: "Who can enter", shown: true },
    { id: "rounds", label: "Rounds", shown: competition.rounds.length > 0 },
    { id: "about", label: "Details", shown: Boolean(competition.description) },
    { id: "dates", label: "Dates", shown: hasDates },
    { id: "prizes", label: "Prizes", shown: competition.prizes.length > 0 },
    { id: "rules", label: "Rules", shown: Boolean(competition.rules) },
    { id: "contact", label: "Contact", shown: hasContact },
  ].filter((part) => part.shown);
  const shown = (id: string) => parts.some((part) => part.id === id);

  return (
    <article>
      <SectionTabs parts={parts} />
      <div className="container-page grid gap-6 py-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <header className="min-w-0 overflow-hidden rounded-2xl border border-border">
          {competition.bannerUrl ? (
            <img src={competition.bannerUrl} alt="" className="aspect-[3/1] w-full object-cover" />
          ) : (
            <div className="flex h-36 justify-end overflow-hidden bg-primary pr-6 sm:h-48 sm:pr-12" aria-hidden="true">
              <img src={artForCompetition(competition.kind)} alt="" className="h-full object-contain" />
            </div>
          )}
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <PhaseBadge phase={phase} />
              {competitionKindLabels[competition.kind]}
            </div>
            <h1 className="mt-3 text-2xl leading-tight font-bold text-balance text-navy sm:text-3xl">{competition.title || "Untitled"}</h1>
            <p className="mt-1 text-muted-foreground">
              By{" "}
              {competition.organisationWebsite ? (
                <a href={competition.organisationWebsite} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">
                  {competition.organisationName}
                </a>
              ) : (
                competition.organisationName
              )}
            </p>
            {competition.summary ? <p className="mt-3 text-pretty">{competition.summary}</p> : null}
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-navy [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_svg]:size-4 [&_svg]:text-primary">
              <li>
                <Users aria-hidden="true" />
                {teamSizeLabel(competition.minTeamSize, competition.maxTeamSize)}
              </li>
              <li>
                <MapPin aria-hidden="true" />
                {competitionModeLabels[competition.mode]}
                {competition.venue ? `, ${competition.venue}` : ""}
              </li>
              <li>
                <Ticket aria-hidden="true" />
                Free entry
              </li>
            </ul>
          </div>
        </header>

        <aside className="h-fit overflow-hidden rounded-2xl border border-border bg-card lg:sticky lg:top-[calc(var(--top-bar,0px)+4rem)] lg:row-span-2">
          {phase === "open" && registrationClosesAt ? (
            <p className="flex items-center justify-center gap-2 bg-primary-soft py-2.5 text-sm font-bold text-primary">
              <CalendarDays className="size-4" aria-hidden="true" />
              <DaysLeft until={registrationClosesAt} />
            </p>
          ) : null}
          <div className="p-5">
            {action}
            <dl className={cn("space-y-3", action && "mt-4 border-t border-border pt-4")}>
              {registrationClosesAt ? (
                <Fact label={phase === "open" || phase === "opening_soon" ? "Register by" : "Registration closed"}>
                  <Moment at={registrationClosesAt} />
                </Fact>
              ) : null}
              <Fact label="Team size">{teamSizeLabel(competition.minTeamSize, competition.maxTeamSize)}</Fact>
              {standing && standing.registeredCount > 0 ? (
                <Fact label="Registered">
                  {standing.registeredCount} {standing.registeredCount === 1 ? "person" : "people"}
                </Fact>
              ) : null}
            </dl>
          </div>
        </aside>

        <div className="min-w-0 space-y-5">
          {shown("results") ? (
            <Section id="results" title="Results">
              <ul className="divide-y divide-border">
                {winners.map((winner) => (
                  <li key={winner.id} className="flex flex-wrap items-center gap-3 py-2">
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
                <li key={line} className="rounded-full bg-secondary px-3 py-1.5 text-sm font-medium">
                  {line}
                </li>
              ))}
            </ul>
            {competition.eligibilityNote ? <PlainText text={competition.eligibilityNote} className="mt-3" /> : null}
          </Section>
          {shown("rounds") ? (
            <Section id="rounds" title="Rounds and timeline">
              <ol className="space-y-4">
                {competition.rounds.map((round, index) => {
                  const date = round.startsAt ?? round.endsAt;
                  return (
                    <li key={round.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-3 sm:gap-4">
                      {date ? (
                        <DateLeaf at={date} />
                      ) : (
                        <span className="flex size-14 items-center justify-center rounded-xl border border-border text-lg font-bold text-navy" aria-hidden="true">
                          {index + 1}
                        </span>
                      )}
                      <div className="rounded-xl bg-primary-soft p-4">
                        <h3 className="font-bold text-navy">{round.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          Round {index + 1}, {roundKindLabels[round.kind].toLowerCase()}
                        </p>
                        {round.instructions ? <PlainText text={round.instructions} className="mt-2" /> : null}
                        <p className="mt-2 text-sm">
                          {round.startsAt ? (
                            <span className="block">
                              Starts <Moment at={round.startsAt} />
                            </span>
                          ) : null}
                          {round.endsAt ? (
                            <span className="block">
                              Ends <Moment at={round.endsAt} />
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Section>
          ) : null}
          {shown("about") ? (
            <Section id="about" title="All you need to know">
              <PlainText text={competition.description} />
            </Section>
          ) : null}
          {shown("dates") ? (
            <Section id="dates" title="Dates and deadlines">
              <dl className="grid gap-3 sm:grid-cols-2 [&>div]:rounded-xl [&>div]:border [&>div]:border-border [&>div]:p-3">
                {registrationOpensAt ? (
                  <Fact label="Registration opens">
                    <Moment at={registrationOpensAt} />
                  </Fact>
                ) : null}
                {registrationClosesAt ? (
                  <Fact label="Registration closes">
                    <Moment at={registrationClosesAt} />
                  </Fact>
                ) : null}
                {startsAt ? (
                  <Fact label="Starts">
                    <Moment at={startsAt} />
                  </Fact>
                ) : null}
                {endsAt ? (
                  <Fact label="Ends">
                    <Moment at={endsAt} />
                  </Fact>
                ) : null}
              </dl>
            </Section>
          ) : null}
          {shown("prizes") ? (
            <Section id="prizes" title="Prizes">
              <dl className="grid gap-3 sm:grid-cols-2">
                {competition.prizes.map((prize) => (
                  <div key={`${prize.place}-${prize.detail}`} className="flex items-start gap-3 rounded-xl border border-border p-4">
                    <Trophy className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0">
                      <dt className="font-bold text-navy">{prize.place}</dt>
                      <dd className="text-sm">{prize.detail}</dd>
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
              <p>
                {competition.contactName ? <span className="block font-semibold text-navy">{competition.contactName}</span> : null}
                {competition.contactEmail ? (
                  <a href={`mailto:${competition.contactEmail}`} className="break-all text-primary underline">
                    {competition.contactEmail}
                  </a>
                ) : null}
                {competition.contactPhone ? <span className="block">{competition.contactPhone}</span> : null}
              </p>
            </Section>
          ) : null}
        </div>
      </div>
    </article>
  );
}
