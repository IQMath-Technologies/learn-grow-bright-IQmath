import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import type { Surface } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import type { CatalogItem } from "@/lib/catalog";
import { listingDate } from "@/lib/catalog-index";
import { useCatalog } from "@/lib/catalog-context";
import {
  eventCta,
  eventDetailHref,
  eventRegisterHref,
  eventTeamHref,
  isEventKind,
} from "@/lib/event-kinds";
import { eventGuideFor } from "@/lib/event-guide";
import { imageForItem } from "@/lib/item-images";
import { useSession } from "@/lib/session";
import { registrationFor } from "@/lib/event-registration";
import { useEventClient } from "@/lib/use-event-client";
import { priceText } from "@/lib/plans";

export function EventCard({ item, surface }: { item: CatalogItem; surface: Surface }) {
  const { content } = useCatalog();
  const { user } = useSession();
  const { ready } = useEventClient();
  if (!isEventKind(item.kind)) return null;
  const guide = eventGuideFor(item.slug, item, content.eventGuides);
  const registered = Boolean(ready && user && registrationFor(item.id, user.email));
  const href = eventDetailHref(item, surface);
  const trainer = guide.people[0]?.name ?? item.organiser;
  const ctaHref = registered
    ? item.kind === "hackathon"
      ? eventTeamHref(item, surface === "public" ? "app" : surface)
      : href
    : user
      ? eventRegisterHref(item, surface)
      : loginPath(eventRegisterHref(item, "app"));

  const facts: [string, string][] = [
    [
      item.kind === "workshop" ? "Trainer" : "Organiser",
      item.kind === "workshop" ? trainer : item.organiser,
    ],
  ];
  facts.push(["Category", item.category]);
  if (item.kind === "hackathon")
    facts.push(["Team", `${guide.minTeam} to ${guide.maxTeam} members`]);
  if (item.kind === "campus") facts.push(["Eligibility", item.eligibility]);
  if (item.kind === "competition") facts.push(["Format", item.duration]);
  const starts = item.startsOn ? listingDate(item.startsOn) : "Date to be announced";
  facts.push([
    "When",
    item.endsOn && item.kind !== "workshop" ? `${starts} to ${listingDate(item.endsOn)}` : starts,
  ]);
  if (item.kind !== "competition") facts.push(["Duration", item.duration]);
  const deadline = guide.deadline || item.endsOn;
  facts.push(["Deadline", deadline ? listingDate(deadline) : "To be announced"]);
  if (typeof item.seatsLeft === "number") facts.push(["Seats left", String(item.seatsLeft)]);
  if (item.prize) facts.push(["Prize", item.prize]);

  const labels = [item.status, item.mode, priceText(item.priceInr)];
  if (item.kind === "workshop") {
    labels.push(
      guide.certificate.toLowerCase().includes("certificate")
        ? "Certificate"
        : "No certificate listed",
    );
  }

  return (
    <article className="relative flex h-full flex-col rounded-2xl border border-border bg-card p-5 hover:border-primary">
      <div className="flex gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-semibold text-navy">
            <AppLink href={href} className="after:absolute after:inset-0 after:rounded-2xl">
              {item.title}
            </AppLink>
          </h2>
          <p className="mt-1 line-clamp-2 text-sm text-pretty text-muted-foreground">
            {item.summary}
          </p>
        </div>
        <img
          src={imageForItem(item)}
          alt=""
          loading="lazy"
          className="size-16 shrink-0 rounded-xl object-cover sm:size-24"
        />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-navy">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
        <ul className="flex flex-wrap gap-2">
          {labels.map((label) => (
            <li
              key={label}
              className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-navy first-letter:uppercase"
            >
              {label}
            </li>
          ))}
        </ul>
        <Button asChild className="relative z-10 h-11 lg:h-11">
          <AppLink href={ctaHref}>{eventCta(item.kind, registered)}</AppLink>
        </Button>
      </div>
    </article>
  );
}
