import { useState } from "react";

import { EmptyState } from "@/components/app/EmptyState";
import { EventDetailPanels } from "@/components/events/EventDetailPanels";
import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import type { Surface } from "@/lib/app-path";
import type { CatalogItem } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { eventGuideFor } from "@/lib/event-guide";
import {
  eventCta,
  eventDetailTabs,
  eventRegisterHref,
  eventSubmitHref,
  eventTeamHref,
  isEventKind,
} from "@/lib/event-kinds";
import { deadlinePassed, registrationFor } from "@/lib/event-registration";
import { imageForItem } from "@/lib/item-images";
import { loginPath } from "@/lib/auth-path";
import { useEventClient } from "@/lib/use-event-client";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export function EventDetailPage({
  item,
  surface = "public",
}: {
  item: CatalogItem | undefined;
  surface?: Surface;
}) {
  const { content } = useCatalog();
  const { user } = useSession();
  const { ready, now, clockReady } = useEventClient();
  const kind = item && isEventKind(item.kind) ? item.kind : null;
  const tabs = kind ? eventDetailTabs(kind) : [];
  const [tab, setTab] = useState<string>(tabs[0] ?? "Overview");

  if (!item || !kind) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Event not found" note="Open an event from the listing." />
      </div>
    );
  }

  const guide = eventGuideFor(item.slug, item, content.eventGuides);
  const registration = ready && user ? registrationFor(item.id, user.email) : null;
  const closed = item.status === "ended" || (clockReady && deadlinePassed(guide.deadline, now));
  const registerHref = user ? eventRegisterHref(item, surface) : loginPath(eventRegisterHref(item, "app"));

  return (
    <div className="bg-card pb-28 lg:bg-background lg:pb-6">
      <div className="container-page py-3">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <img src={imageForItem(item)} alt="" className="h-44 w-full object-cover sm:h-56" />
          <div className="p-4">
            <p className="text-sm font-semibold text-primary capitalize">{item.kind.replace("-", " ")}</p>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-navy sm:text-3xl">{item.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{item.summary}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-secondary px-2 py-1 capitalize">{item.status}</span>
              <span className="rounded-full bg-secondary px-2 py-1 capitalize">{item.mode}</span>
              <span className="rounded-full bg-secondary px-2 py-1">{item.priceInr === 0 ? "Free" : `₹${item.priceInr}`}</span>
              <span className="rounded-full bg-secondary px-2 py-1">Deadline {guide.deadline}</span>
              {registration ? <span className="rounded-full bg-secondary px-2 py-1">{registration.status}</span> : null}
            </div>
          </div>
        </div>

        <div className="mt-3 flex gap-3 overflow-x-auto border-b border-border text-sm">
          {tabs.map((entry) => (
            <button
              key={entry}
              type="button"
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center border-b-2 px-1 font-semibold",
                tab === entry ? "border-primary text-primary" : "border-transparent text-muted-foreground",
              )}
              onClick={() => setTab(entry)}
            >
              {entry}
            </button>
          ))}
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="space-y-3">
            <EventDetailPanels item={item} guide={guide} tab={tab} />
          </div>
          <aside className="h-fit rounded-2xl border border-border bg-card p-4 shadow-soft">
            <p className="font-display text-2xl font-extrabold text-navy">{item.priceInr === 0 ? "Free" : `₹${item.priceInr}`}</p>
            <p className="mt-2 text-sm text-muted-foreground">Registration deadline {guide.deadline}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {closed ? "Registration closed" : registration ? registration.status : "Registration open"}
            </p>
            {registration ? (
              <div className="mt-4 space-y-2">
                <p className="text-sm text-navy">Registration ID {registration.id}</p>
                {kind === "hackathon" ? (
                  <>
                    <Button asChild className="w-full rounded-full">
                      <AppLink href={eventTeamHref(item, surface === "public" ? "app" : surface)}>Manage team</AppLink>
                    </Button>
                    <Button asChild variant="outline" className="w-full rounded-full">
                      <AppLink href={eventSubmitHref(item, surface === "public" ? "app" : surface)}>Submission portal</AppLink>
                    </Button>
                  </>
                ) : (
                  <Button asChild className="w-full rounded-full">
                    <AppLink href="/dashboard/registrations">Open my events</AppLink>
                  </Button>
                )}
              </div>
            ) : closed ? (
              <Button type="button" className="mt-4 w-full rounded-full" disabled>
                Registration closed
              </Button>
            ) : (
              <Button asChild className="mt-4 w-full rounded-full">
                <AppLink href={registerHref}>{user ? eventCta(kind, false) : "Sign in to register"}</AppLink>
              </Button>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
