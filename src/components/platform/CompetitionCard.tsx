import { AppLink } from "@/components/common/AppLink";
import { Moment } from "@/components/platform/Moment";
import { PhaseBadge } from "@/components/platform/status";
import { teamSizeLabel } from "@/lib/platform/moments";
import { competitionKindLabels, competitionModeLabels, type CompetitionCard as Card } from "@/lib/platform/types";

export function CompetitionCard({ card }: { card: Card }) {
  return (
    <article className="card-hover relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
      {card.bannerUrl ? (
        <img src={card.bannerUrl} alt="" loading="lazy" className="aspect-[2/1] w-full object-cover" />
      ) : (
        <div className="flex aspect-[2/1] w-full items-end bg-navy p-4" aria-hidden="true">
          <span className="line-clamp-2 font-display text-xl font-bold text-navy-foreground">{competitionKindLabels[card.kind]}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <PhaseBadge phase={card.phase} />
        <h3 className="mt-3 text-lg leading-snug font-bold text-navy">
          <AppLink href={`/competitions/${card.slug}`} className="after:absolute after:inset-0">
            {card.title}
          </AppLink>
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">{card.organisationName}</p>
        <p className="mt-2 line-clamp-2 text-sm">{card.summary}</p>
        <div className="mt-auto pt-4 text-sm text-muted-foreground">
          <p>
            {competitionModeLabels[card.mode]} · {teamSizeLabel(card.minTeamSize, card.maxTeamSize)}
          </p>
          {card.phase === "open" && card.registrationClosesAt ? (
            <p className="mt-1 font-medium text-navy">
              Register by <Moment at={card.registrationClosesAt} dayOnly />
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
