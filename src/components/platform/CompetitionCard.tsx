import { CalendarDays, MapPin, Users } from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { Fact, ItemTile } from "@/components/common/ItemTile";
import { DaysLeft } from "@/components/platform/DaysLeft";
import { PhaseBadge } from "@/components/platform/status";
import { finishFor } from "@/lib/finishes";
import { teamSizeLabel } from "@/lib/platform/moments";
import { competitionKindLabels, competitionModeLabels, competitionPhaseLabels, type CompetitionCard as Card } from "@/lib/platform/types";
import { cn } from "@/lib/utils";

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
  const tags = [competitionKindLabels[card.kind], "Free entry"];
  return (
    <article className="relative flex h-full flex-col rounded-2xl border border-border bg-card p-5 hover:border-primary">
      <div className="flex gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-semibold text-navy">
            <AppLink href={`/competitions/${card.slug}`} className="after:absolute after:inset-0 after:rounded-2xl">
              {card.title}
            </AppLink>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{card.organisationName}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Fact icon={<Users aria-hidden="true" />}>{teamSizeLabel(card.minTeamSize, card.maxTeamSize)}</Fact>
            <Fact icon={<MapPin aria-hidden="true" />}>{competitionModeLabels[card.mode]}</Fact>
          </div>
        </div>
        <img
          src={card.bannerUrl ?? artForCompetition(card.kind)}
          alt=""
          loading="lazy"
          className={cn("size-16 shrink-0 rounded-xl object-cover sm:size-24", finishFor(card.bannerUrl ?? artForCompetition(card.kind), "strong"))}
        />
      </div>
      <p className="mt-3 line-clamp-2 max-w-[40rem] text-sm text-pretty">{card.summary}</p>
      <div className="mt-auto flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <PhaseBadge phase={card.phase} />
          {tags.map((tag) => (
            <span key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-navy">
              {tag}
            </span>
          ))}
        </div>
        {card.phase === "open" && card.registrationClosesAt ? (
          <p className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-navy">
            <CalendarDays className="size-4" aria-hidden="true" />
            {timing(card)}
          </p>
        ) : null}
      </div>
    </article>
  );
}

/** The small card of the home page rows. */
export function CompetitionTile({ card }: { card: Card }) {
  return (
    <ItemTile
      href={`/competitions/${card.slug}`}
      image={card.bannerUrl ?? artForCompetition(card.kind)}
      drawing={!card.bannerUrl}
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

/** The tall poster of the home page's featured row: what it is on top, one large picture below. */
export function CompetitionPoster({ card }: { card: Card }) {
  return (
    <article
      className={cn(
        "card-hover relative flex aspect-[4/5] w-72 flex-col overflow-hidden rounded-3xl sm:w-80",
        finishFor(card.bannerUrl ?? artForCompetition(card.kind), "strong"),
      )}
    >
      <div className="p-6 pb-4 sm:p-7 sm:pb-4">
        <p className="truncate text-sm text-navy/80">{card.organisationName}</p>
        <h3 className="mt-1 line-clamp-2 text-2xl font-semibold text-balance text-navy">
          <AppLink href={`/competitions/${card.slug}`} className="after:absolute after:inset-0">
            {card.title}
          </AppLink>
        </h3>
        <p className="mt-2 text-sm font-medium text-navy">{timing(card)}</p>
        <p className="mt-0.5 text-sm text-navy/80">
          {competitionKindLabels[card.kind]}, {competitionModeLabels[card.mode].toLowerCase()}, free entry
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        <img
          src={card.bannerUrl ?? artForCompetition(card.kind)}
          alt=""
          loading="lazy"
          className={card.bannerUrl ? "size-full object-cover" : "size-full object-contain px-6 pb-6"}
        />
      </div>
    </article>
  );
}
