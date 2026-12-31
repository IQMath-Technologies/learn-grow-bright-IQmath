import { useState } from "react";

import { EmptyState } from "@/components/app/EmptyState";
import { EventDetailPanels } from "@/components/events/EventDetailPanels";
import { AppLink } from "@/components/common/AppLink";
import { ToggleChips } from "@/components/common/ToggleChips";
import { Button } from "@/components/ui/button";
import { ItemPage, type ItemFact } from "@/components/practice/ItemPage";
import { sectionHref, type Surface } from "@/lib/app-path";
import { kindPaths, type CatalogItem } from "@/lib/catalog";
import { listingDate } from "@/lib/catalog-index";
import { useCatalog } from "@/lib/catalog-context";
import { eventGuideFor } from "@/lib/event-guide";
import {
  eventCta,
  eventDetailTabs,
  eventRegisterHref,
  eventSubmitHref,
  eventTeamHref,
  isEventKind,
  type EventKind,
} from "@/lib/event-kinds";
import { deadlinePassed, registrationFor } from "@/lib/event-registration";
import { loginPath } from "@/lib/auth-path";
import { useEventClient } from "@/lib/use-event-client";
import { useSession } from "@/lib/session";
import { priceText } from "@/lib/plans";

const listNames: Record<EventKind, string> = {
  workshop: "Workshops",
  competition: "Competitions",
  hackathon: "Hackathons",
  campus: "Campus challenges",
};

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

  const workspace = surface === "public" ? "app" : surface;
  const facts: ItemFact[] = [
    ["Price", priceText(item.priceInr)],
    ["Deadline", listingDate(guide.deadline)],
  ];
  if (item.startsOn) facts.push(["Starts", listingDate(item.startsOn)]);
  facts.push([
    "Mode",
    <span key="mode" className="capitalize">
      {item.mode}
    </span>,
  ]);
  facts.push([
    "Status",
    <span key="status" className="capitalize">
      {item.status}
    </span>,
  ]);
  facts.push(["Registration", closed ? "Closed" : registration ? registration.status : "Open"]);
  if (registration) facts.push(["Registration ID", registration.id]);

  return (
    <ItemPage
      item={item}
      title={item.title}
      back={{ href: sectionHref(kindPaths[kind], surface), label: listNames[kind] }}
      facts={facts}
      action={
        registration ? (
          kind === "hackathon" ? (
            <>
              <Button asChild size="xl">
                <AppLink href={eventTeamHref(item, workspace)}>Manage team</AppLink>
              </Button>
              <Button asChild size="xl" variant="outline">
                <AppLink href={eventSubmitHref(item, workspace)}>Submission portal</AppLink>
              </Button>
            </>
          ) : (
            <Button asChild size="xl">
              <AppLink href="/dashboard/registrations">Open my events</AppLink>
            </Button>
          )
        ) : closed ? (
          <Button type="button" size="xl" disabled>
            Registration closed
          </Button>
        ) : (
          <Button asChild size="xl">
            <AppLink href={registerHref}>{user ? eventCta(kind, false) : "Log in to register"}</AppLink>
          </Button>
        )
      }
    >
      <ToggleChips
        label={`About ${item.title}`}
        options={tabs.map((entry) => ({ value: entry, label: entry }))}
        value={tab}
        onChange={setTab}
      />
      <EventDetailPanels item={item} guide={guide} tab={tab} />
    </ItemPage>
  );
}
