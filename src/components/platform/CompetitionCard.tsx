import { CalendarDays, MapPin, Users } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { Fact, ItemTile } from "@/components/common/ItemTile";
import { DaysLeft } from "@/components/platform/DaysLeft";
import { PhaseBadge } from "@/components/platform/status";
import { teamSizeLabel } from "@/lib/platform/moments";
import { competitionKindLabels, competitionModeLabels, competitionPhaseLabels, type CompetitionCard as Card } from "@/lib/platform/types";

const kindArt: Record<Card["kind"], string> = {
  hackathon: "hackathons",
  coding: "coding",
  case: "hiring",
  quiz: "tests",
  design: "workshops",
  other: "competitions",
};

export function artForCompetition(kind: Card["kind"]) {
  return `/icons/${kindArt[kind]}.png`;
}

function timing(card: Card) {
  return card.phase === "open" && card.registrationClosesAt ? <DaysLeft until={card.registrationClosesAt} /> : competitionPhaseLabels[card.phase];
}

/** The wide card of the competitions page. */
export function CompetitionCard({ card }: { card: Card }) {
  return (
    <article className="relative flex h-full gap-4 rounded-2xl border border-border bg-card p-4 hover:border-primary sm:p-5">
      <div className="min-w-0 flex-1">
        <h2 className="text-lg leading-snug font-bold text-navy">
          <AppLink href={`/competitions/${card.slug}`} className="after:absolute after:inset-0">
            {card.title}
          </AppLink>
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{card.organisationName}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
          <Fact icon={<Users aria-hidden="true" />}>{teamSizeLabel(card.minTeamSize, card.maxTeamSize)}</Fact>
          <Fact icon={<MapPin aria-hidden="true" />}>{competitionModeLabels[card.mode]}</Fact>
        </div>
        <p className="mt-3 line-clamp-2 text-sm">{card.summary}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <PhaseBadge phase={card.phase} />
          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">{competitionKindLabels[card.kind]}</span>
          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">Free entry</span>
          {card.phase === "open" && card.registrationClosesAt ? (
            <span className="ml-auto flex items-center gap-1.5 text-sm font-semibold text-navy">
              <CalendarDays className="size-4 text-primary" aria-hidden="true" />
              {timing(card)}
            </span>
          ) : null}
        </div>
      </div>
      <img
        src={card.bannerUrl ?? artForCompetition(card.kind)}
        alt=""
        loading="lazy"
        className="size-16 shrink-0 rounded-xl border border-border bg-primary-soft object-cover sm:size-24"
      />
    </article>
  );
}

/** The small card of the home page rows. */
export function CompetitionTile({ card }: { card: Card }) {
  return (
    <ItemTile
      href={`/competitions/${card.slug}`}
      image={card.bannerUrl ?? artForCompetition(card.kind)}
      title={card.title}
      by={card.organisationName}
      facts={
        <>
          <Fact icon={<CalendarDays aria-hidden="true" />}>{timing(card)}</Fact>
          <Fact icon={<MapPin aria-hidden="true" />}>{competitionModeLabels[card.mode]}</Fact>
        </>
      }
    />
  );
}

/** The tall poster of the home page's featured row. */
export function CompetitionPoster({ card }: { card: Card }) {
  return (
    <article className="relative w-72 sm:w-80">
      <div className="flex aspect-[4/5] flex-col overflow-hidden rounded-2xl bg-navy text-navy-foreground">
        {card.bannerUrl ? (
          <img src={card.bannerUrl} alt="" loading="lazy" className="min-h-0 w-full flex-1 object-cover" />
        ) : (
          <div className="flex min-h-0 flex-1 items-center justify-center bg-primary">
            <img src={artForCompetition(card.kind)} alt="" loading="lazy" className="h-full object-contain p-6" />
          </div>
        )}
        <div className="p-5">
          <p className="text-sm text-navy-muted">{card.organisationName}</p>
          <h3 className="mt-1 line-clamp-2 text-xl leading-tight font-bold">
            <AppLink href={`/competitions/${card.slug}`} className="after:absolute after:inset-0">
              {card.title}
            </AppLink>
          </h3>
          <p className="mt-2 text-sm font-semibold">{timing(card)}</p>
        </div>
      </div>
      <p className="mt-3 flex gap-2 text-xs font-medium text-muted-foreground">
        <span className="rounded-full border border-border px-2.5 py-1">{competitionModeLabels[card.mode]}</span>
        <span className="rounded-full border border-border px-2.5 py-1">Free</span>
        <span className="rounded-full border border-border px-2.5 py-1">{competitionKindLabels[card.kind]}</span>
      </p>
    </article>
  );
}
