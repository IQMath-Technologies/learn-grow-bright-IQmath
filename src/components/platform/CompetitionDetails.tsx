import type { ReactNode } from "react";

import { Moment } from "@/components/platform/Moment";
import { PlainText } from "@/components/platform/PlainText";
import { OutcomeBadge, PhaseBadge } from "@/components/platform/status";
import { teamSizeLabel } from "@/lib/platform/moments";
import { competitionKindLabels, competitionModeLabels, roundKindLabels, type CompetitionView, type PublicCompetitionView } from "@/lib/platform/types";
import { siteConfig } from "@/lib/site-config";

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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border pt-6">
      <h2 className="text-xl font-bold text-navy">{title}</h2>
      <div className="mt-3">{children}</div>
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
  return (
    <article className="container-page py-6 lg:py-10">
      {competition.bannerUrl ? (
        <img src={competition.bannerUrl} alt="" className="mb-6 aspect-[3/1] w-full rounded-2xl object-cover" />
      ) : null}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
        <header className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <PhaseBadge phase={competition.phase} />
            {competitionKindLabels[competition.kind]}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold text-balance text-navy sm:text-4xl">{competition.title || "Untitled"}</h1>
          <p className="mt-2 text-muted-foreground">
            By{" "}
            {competition.organisationWebsite ? (
              <a href={competition.organisationWebsite} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">
                {competition.organisationName}
              </a>
            ) : (
              competition.organisationName
            )}
          </p>
          {competition.summary ? <p className="mt-4 text-lg text-pretty">{competition.summary}</p> : null}
        </header>

        <aside className="h-fit rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-20 lg:row-span-2">
          {action}
          <dl className="mt-5 space-y-3">
            {competition.registrationOpensAt && competition.phase === "opening_soon" ? (
              <Fact label="Registration opens">
                <Moment at={competition.registrationOpensAt} />
              </Fact>
            ) : null}
            {competition.registrationClosesAt ? (
              <Fact label={competition.phase === "open" || competition.phase === "opening_soon" ? "Register by" : "Registration closed"}>
                <Moment at={competition.registrationClosesAt} />
              </Fact>
            ) : null}
            {competition.startsAt ? (
              <Fact label="Starts">
                <Moment at={competition.startsAt} />
              </Fact>
            ) : null}
            {competition.endsAt ? (
              <Fact label="Ends">
                <Moment at={competition.endsAt} />
              </Fact>
            ) : null}
            <Fact label="Where">
              {competitionModeLabels[competition.mode]}
              {competition.venue ? `, ${competition.venue}` : ""}
            </Fact>
            <Fact label="Team size">{teamSizeLabel(competition.minTeamSize, competition.maxTeamSize)}</Fact>
            <Fact label="Entry fee">Free</Fact>
            {standing && standing.registeredCount > 0 ? (
              <Fact label="Registered">
                {standing.registeredCount} {standing.registeredCount === 1 ? "person" : "people"}
              </Fact>
            ) : null}
          </dl>
        </aside>

        <div className="min-w-0 space-y-6">
          {standing && standing.winners.length > 0 ? (
            <Section title="Results">
              <ul className="divide-y divide-border">
                {standing.winners.map((winner) => (
                  <li key={winner.id} className="flex flex-wrap items-center gap-3 py-2">
                    <OutcomeBadge outcome={winner.outcome} />
                    <span className="font-semibold text-navy">{winner.name}</span>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
          {competition.description ? (
            <Section title="About">
              <PlainText text={competition.description} />
            </Section>
          ) : null}
          <Section title="Who can enter">
            <ul className="list-disc space-y-1 pl-5">
              {eligibility(competition).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {competition.eligibilityNote ? <PlainText text={competition.eligibilityNote} className="mt-3" /> : null}
          </Section>
          {competition.rounds.length > 0 ? (
            <Section title="Rounds">
              <ol className="space-y-5">
                {competition.rounds.map((round, index) => (
                  <li key={round.id} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">{index + 1}</span>
                    <div>
                      <h3 className="text-base font-bold text-navy">{round.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {roundKindLabels[round.kind]}
                        {round.startsAt ? (
                          <>
                            <br />
                            From <Moment at={round.startsAt} />
                          </>
                        ) : null}
                        {round.endsAt ? (
                          <>
                            <br />
                            Until <Moment at={round.endsAt} />
                          </>
                        ) : null}
                      </p>
                      {round.instructions ? <PlainText text={round.instructions} className="mt-2" /> : null}
                    </div>
                  </li>
                ))}
              </ol>
            </Section>
          ) : null}
          {competition.prizes.length > 0 ? (
            <Section title="Prizes">
              <dl className="divide-y divide-border">
                {competition.prizes.map((prize) => (
                  <div key={`${prize.place}-${prize.detail}`} className="py-2 sm:grid sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
                    <dt className="font-semibold text-navy">{prize.place}</dt>
                    <dd>{prize.detail}</dd>
                  </div>
                ))}
              </dl>
            </Section>
          ) : null}
          {competition.rules ? (
            <Section title="Rules">
              <PlainText text={competition.rules} />
            </Section>
          ) : null}
          {competition.contactEmail || competition.contactPhone ? (
            <Section title="Questions?">
              <p>
                {competition.contactName ? `Ask ${competition.contactName}. ` : null}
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
