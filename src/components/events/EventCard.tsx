import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import type { Surface } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import type { CatalogItem } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { eventCta, eventDetailHref, eventRegisterHref, eventTeamHref, isEventKind } from "@/lib/event-kinds";
import { eventGuideFor } from "@/lib/event-guide";
import { imageForItem } from "@/lib/item-images";
import { useSession } from "@/lib/session";
import { registrationFor } from "@/lib/event-registration";
import { useEventClient } from "@/lib/use-event-client";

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

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      <AppLink href={href} className="block">
        <img src={imageForItem(item)} alt="" className="h-36 w-full object-cover" />
      </AppLink>
      <div className="space-y-2 p-4">
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-secondary px-2 py-1 capitalize">{item.status}</span>
          <span className="rounded-full bg-secondary px-2 py-1 capitalize">{item.mode}</span>
          <span className="rounded-full bg-secondary px-2 py-1">{item.priceInr === 0 ? "Free" : `₹${item.priceInr}`}</span>
          {item.kind === "workshop" ? (
            <span className="rounded-full bg-secondary px-2 py-1">
              {guide.certificate.toLowerCase().includes("certificate") ? "Certificate" : "No certificate listed"}
            </span>
          ) : null}
        </div>
        <h2 className="font-display text-lg font-bold text-navy">
          <AppLink href={href}>{item.title}</AppLink>
        </h2>
        <p className="line-clamp-2 text-sm text-muted-foreground">{item.summary}</p>
        <dl className="grid gap-1 text-sm text-muted-foreground">
          <div>
            <dt className="inline font-medium text-navy">Category: </dt>
            <dd className="inline">{item.category}</dd>
          </div>
          {item.kind === "workshop" ? (
            <div>
              <dt className="inline font-medium text-navy">Trainer: </dt>
              <dd className="inline">{trainer}</dd>
            </div>
          ) : (
            <div>
              <dt className="inline font-medium text-navy">Organiser: </dt>
              <dd className="inline">{item.organiser}</dd>
            </div>
          )}
          {item.kind === "hackathon" ? (
            <div>
              <dt className="inline font-medium text-navy">Team: </dt>
              <dd className="inline">
                {guide.minTeam}-{guide.maxTeam} members
              </dd>
            </div>
          ) : null}
          {item.kind === "campus" ? (
            <div>
              <dt className="inline font-medium text-navy">Eligibility: </dt>
              <dd className="inline">{item.eligibility}</dd>
            </div>
          ) : null}
          {item.kind === "competition" ? (
            <div>
              <dt className="inline font-medium text-navy">Format: </dt>
              <dd className="inline">{item.duration}</dd>
            </div>
          ) : null}
          <div>
            <dt className="inline font-medium text-navy">When: </dt>
            <dd className="inline">
              {item.startsOn ?? "Date to be announced"}
              {item.endsOn && item.kind !== "workshop" ? ` to ${item.endsOn}` : ""} · {item.duration}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium text-navy">Deadline: </dt>
            <dd className="inline">{guide.deadline || item.endsOn || "To be announced"}</dd>
          </div>
          {typeof item.seatsLeft === "number" ? (
            <div>
              <dt className="inline font-medium text-navy">Seats: </dt>
              <dd className="inline">{item.seatsLeft}</dd>
            </div>
          ) : null}
          {item.prize ? (
            <div>
              <dt className="inline font-medium text-navy">Prize: </dt>
              <dd className="inline">{item.prize}</dd>
            </div>
          ) : null}
        </dl>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button asChild variant="outline" className="rounded-full">
            <AppLink href={href}>View Details</AppLink>
          </Button>
          <Button asChild className="rounded-full">
            <AppLink href={ctaHref}>{eventCta(item.kind, registered)}</AppLink>
          </Button>
        </div>
      </div>
    </article>
  );
}
