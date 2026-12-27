import { useEffect, useState } from "react";

import { EmptyState } from "@/components/app/EmptyState";
import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/lib/catalog-context";
import { eventDetailHref, eventSubmitHref, eventTeamHref } from "@/lib/event-kinds";
import { registrationsForUser, type EventRegistration } from "@/lib/event-registration";
import { useSession } from "@/lib/session";

export function MyEventsPage() {
  const { user } = useSession();
  const { items, ready } = useCatalog();
  const [rows, setRows] = useState<EventRegistration[]>([]);

  useEffect(() => {
    if (!ready || !user) {
      setRows([]);
      return;
    }
    setRows(registrationsForUser(user.email));
  }, [ready, user]);

  if (!ready) {
    return <p className="text-sm text-muted-foreground">Loading your events…</p>;
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title="No event registrations yet"
        note="Register for a workshop, competition, hackathon or campus challenge. Your IDs appear here."
      />
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((row) => {
        const item = items.find((entry) => entry.id === row.listingId);
        return (
          <article key={row.id} className="rounded-2xl border border-border bg-card p-4">
            <p className="text-xs font-semibold uppercase text-primary">{row.kind.replace("-", " ")}</p>
            <h2 className="mt-1 font-display text-xl font-bold text-navy">{row.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {row.id} · {row.status}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {item ? (
                <Button asChild variant="outline" className="rounded-full">
                  <AppLink href={eventDetailHref(item, "app")}>View event</AppLink>
                </Button>
              ) : null}
              {item && row.kind === "hackathon" ? (
                <>
                  <Button asChild className="rounded-full">
                    <AppLink href={eventTeamHref(item, "app")}>Manage team</AppLink>
                  </Button>
                  <Button asChild variant="outline" className="rounded-full">
                    <AppLink href={eventSubmitHref(item, "app")}>Submission portal</AppLink>
                  </Button>
                </>
              ) : null}
            </div>
          </article>
        );
      })}
    </div>
  );
}
