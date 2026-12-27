import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { kindLabels, type CatalogItem } from "@/lib/catalog";
import {
  isEventRegistrationStatus,
  readEventRegistrations,
  updateRegistrationStatus,
  type EventRegistration,
  type EventRegistrationStatus,
} from "@/lib/event-registration";
import { isRegisterKind } from "@/lib/listing-action";
import {
  deleteInboxItem,
  readInbox,
  registrationGroupKey,
  updateInboxStatus,
  type InboxItem,
} from "@/lib/inbox";
import { downloadEventRegistrationExcel, downloadRegistrationExcel } from "@/lib/registration-excel";

const eventStatuses: EventRegistrationStatus[] = [
  "Registered",
  "Pending Approval",
  "Waitlisted",
  "Confirmed",
  "In Progress",
  "Submission Pending",
  "Submitted",
  "Shortlisted",
  "Winner",
  "Completed",
  "Cancelled",
];

interface RegistrationGroup {
  key: string;
  title: string;
  kindLabel: string;
  rows: InboxItem[];
}

function groupRegistrations(items: InboxItem[], listings: CatalogItem[]): RegistrationGroup[] {
  const registrations = items.filter((item) => item.kind === "registration");
  const groups = new Map<string, RegistrationGroup>();

  for (const listing of listings.filter((item) => isRegisterKind(item.kind))) {
    groups.set(listing.id, {
      key: listing.id,
      title: listing.title,
      kindLabel: kindLabels[listing.kind],
      rows: [],
    });
  }

  for (const row of registrations) {
    const key = registrationGroupKey(row);
    const existing = groups.get(key) ?? groups.get(row.title);
    if (existing) {
      existing.rows = [...existing.rows, row];
      continue;
    }
    groups.set(key, {
      key,
      title: row.title,
      kindLabel: kindLabelFor(row.listingKind),
      rows: [row],
    });
  }

  return [...groups.values()].toSorted((left, right) => left.title.localeCompare(right.title));
}

function kindLabelFor(value: string | undefined) {
  if (
    value === "workshop" ||
    value === "competition" ||
    value === "hackathon" ||
    value === "campus" ||
    value === "live-course"
  ) {
    return kindLabels[value];
  }
  return "Event";
}

function eventRowFor(row: InboxItem, eventRows: EventRegistration[]) {
  return eventRows.find((entry) => entry.listingId === row.listingId && entry.email === row.email) ?? null;
}

export function RegistrationInbox({ listings }: { listings: CatalogItem[] }) {
  const [items, setItems] = useState<InboxItem[]>([]);
  const [eventRows, setEventRows] = useState<EventRegistration[]>([]);
  const [openRow, setOpenRow] = useState<InboxItem | null>(null);
  const groups = useMemo(() => groupRegistrations(items, listings), [items, listings]);
  const otherItems = items.filter((item) => item.kind !== "registration");

  const refresh = () => {
    setItems(readInbox());
    setEventRows(readEventRegistrations());
  };

  useEffect(() => {
    setItems(readInbox());
    setEventRows(readEventRegistrations());
  }, []);

  return (
    <div className="space-y-6">
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">No event registrations yet.</p>
      ) : (
        groups.map((group) => (
          <section key={group.key} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase text-primary">{group.kindLabel}</p>
                <h2 className="font-display text-xl font-bold text-navy">{group.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {group.rows.length} registration{group.rows.length === 1 ? "" : "s"}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const listingEvents = eventRows.filter((entry) => entry.listingId === group.key);
                  const download =
                    listingEvents.length > 0
                      ? downloadEventRegistrationExcel(group.title, listingEvents)
                      : downloadRegistrationExcel(group.title, group.rows);
                  void download.catch(() => {
                    toast.error("Could not download the Excel file.");
                  });
                }}
              >
                Download Excel
              </Button>
            </div>
            <div className="mt-4 max-w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>College</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Registered</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-muted-foreground">
                        No registrations for this event yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    group.rows.map((row) => {
                      const eventRow = eventRowFor(row, eventRows);
                      return (
                      <TableRow key={row.id}>
                        <TableCell>{eventRow?.id ?? "—"}</TableCell>
                        <TableCell>{row.name}</TableCell>
                        <TableCell>{row.email}</TableCell>
                        <TableCell>{row.college || "—"}</TableCell>
                        <TableCell>
                          {eventRow ? (
                            <select
                              className="h-9 rounded-md border border-input px-2 text-sm"
                              value={eventRow.status}
                              aria-label={`Status for ${row.name}`}
                              onChange={(event) => {
                                if (!isEventRegistrationStatus(event.target.value)) return;
                                updateRegistrationStatus(eventRow.id, event.target.value);
                                refresh();
                              }}
                            >
                              {eventStatuses.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          ) : (
                            row.status
                          )}
                        </TableCell>
                        <TableCell>{new Date(row.at).toLocaleString()}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Button type="button" variant="outline" onClick={() => setOpenRow(row)}>
                              View
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                updateInboxStatus(row.id, "reviewed");
                                refresh();
                              }}
                            >
                              Mark reviewed
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </section>
        ))
      )}

      {otherItems.length > 0 ? (
        <section>
          <h2 className="font-display text-xl font-bold text-navy">Other submissions</h2>
          <ul className="mt-3 space-y-3">
            {otherItems.map((item) => (
              <li key={item.id} className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs font-semibold uppercase text-primary">{item.kind}</p>
                <p className="mt-1 font-semibold text-navy">{item.title}</p>
                <p className="text-sm text-muted-foreground">
                  {item.name} · {item.email} · {item.status}
                </p>
                <p className="mt-2 text-sm">{item.body}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      updateInboxStatus(item.id, "reviewed");
                      refresh();
                    }}
                  >
                    Mark reviewed
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      updateInboxStatus(item.id, "closed");
                      refresh();
                    }}
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      deleteInboxItem(item.id);
                      refresh();
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Dialog open={openRow !== null} onOpenChange={(open) => !open && setOpenRow(null)}>
        <DialogContent className="max-h-[90dvh] w-[calc(100vw-1.5rem)] overflow-y-auto sm:w-full">
          <DialogHeader>
            <DialogTitle>{openRow?.name ?? "Registration"}</DialogTitle>
            <DialogDescription>Full registration details for {openRow?.title ?? "this event"}.</DialogDescription>
          </DialogHeader>
          {openRow ? (
            <dl className="grid gap-3 text-sm">
              <Detail label="Event" value={openRow.title} />
              <Detail label="Type" value={kindLabelFor(openRow.listingKind)} />
              <Detail label="Registration ID" value={eventRowFor(openRow, eventRows)?.id ?? "—"} />
              <Detail label="Event status" value={eventRowFor(openRow, eventRows)?.status ?? openRow.status} />
              <Detail label="Name" value={openRow.name} />
              <Detail label="Email" value={openRow.email} />
              <Detail label="College or company" value={openRow.college || "—"} />
              <Detail label="Year or role" value={openRow.year || "—"} />
              <Detail label="Team" value={openRow.team || "—"} />
              <Detail label="Phone" value={openRow.phone || "—"} />
              <Detail label="Note" value={openRow.note || openRow.body || "—"} />
              <Detail label="Status" value={openRow.status} />
              <Detail label="Registered at" value={new Date(openRow.at).toLocaleString()} />
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-navy">{value}</dd>
    </div>
  );
}
