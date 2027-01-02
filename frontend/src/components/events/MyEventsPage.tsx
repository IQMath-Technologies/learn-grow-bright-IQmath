import { useEffect, useState } from "react";

import { EmptyState } from "@/components/app/EmptyState";
import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
    return (
      <div role="status" aria-label="Loading" className="space-y-4">
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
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
    <div className="max-w-[48rem] space-y-4 lg:space-y-5">
      {rows.map((row) => {
        const item = items.find((entry) => entry.id === row.listingId);
        return (
          <article key={row.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
            <p className="text-sm text-muted-foreground first-letter:uppercase">{row.kind.replace("-", " ")}</p>
            <h2 className="mt-1 text-lg font-semibold text-navy">{row.title}</h2>
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex gap-2">
                <dt className="text-muted-foreground">Status</dt>
                <dd className="font-medium text-navy">{row.status}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted-foreground">Registration ID</dt>
                <dd className="font-medium text-navy">{row.id}</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {item ? (
                <Button asChild variant="outline" className="h-11">
                  <AppLink href={eventDetailHref(item, "app")}>View event</AppLink>
                </Button>
              ) : null}
              {item && row.kind === "hackathon" ? (
                <>
                  <Button asChild className="h-11">
                    <AppLink href={eventTeamHref(item, "app")}>Manage team</AppLink>
                  </Button>
                  <Button asChild variant="outline" className="h-11">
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
