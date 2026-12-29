import { createFileRoute, getRouteApi, useRouter } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { Moment, useTimeZone } from "@/components/platform/Moment";
import { CopyButton } from "@/components/platform/CopyButton";
import { selectClass } from "@/components/platform/Field";
import { StatusBadge } from "@/components/platform/Notice";
import { OutcomeBadge } from "@/components/platform/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadEntries } from "@/lib/platform/entries-excel";
import { loaded } from "@/lib/platform/guards";
import { formatMoment } from "@/lib/platform/moments";
import { listEntriesFn, organiserRemoveMemberFn } from "@/lib/platform/platform.functions";
import { cn } from "@/lib/utils";
import { outcomeLabels, outcomes, type OrganiserEntryView } from "@/lib/platform/types";

export const Route = createFileRoute("/organise/competitions/$id/entries")({
  loader: async ({ params }) => loaded(await listEntriesFn({ data: { competitionId: params.id } })),
  component: EntriesTab,
});

const parent = getRouteApi("/organise/competitions/$id");

function matches(entry: OrganiserEntryView, query: string) {
  const text = [
    entry.teamName ?? "",
    ...entry.members.flatMap((member) => [member.name, member.email, member.institution]),
  ].join(" ");
  return text.toLowerCase().includes(query.trim().toLowerCase());
}

/** `group` is "all", "confirmed", "incomplete" or an outcome. */
function inGroup(entry: OrganiserEntryView, group: string) {
  if (group === "confirmed") return entry.confirmed;
  if (group === "incomplete") return !entry.confirmed;
  return group === "all" || entry.latestResult?.outcome === group;
}

function EntriesTab() {
  const entries = Route.useLoaderData();
  const competition = parent.useLoaderData();
  const zone = useTimeZone();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const shown = entries.filter((entry) => inGroup(entry, group) && matches(entry, query));
  const groups = outcomes.filter((outcome) =>
    entries.some((entry) => entry.latestResult?.outcome === outcome),
  );
  const addresses = shown.flatMap((entry) => entry.members.map((member) => member.email)).filter((email) => !email.endsWith("@deleted.invalid"));
  const people = entries.reduce((sum, entry) => sum + entry.members.length, 0);
  const confirmed = entries.filter((entry) => entry.confirmed).length;

  if (entries.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-card px-5 py-12 text-center text-muted-foreground">
        Nobody has registered yet. Share the public page to get the word out.
      </p>
    );
  }

  const exportShown = async () => {
    try {
      await downloadEntries(competition.title, shown, (iso) => formatMoment(iso, zone));
    } catch {
      toast.error("The file could not be made. Try again.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          <strong className="text-navy">{entries.length}</strong>{" "}
          {entries.length === 1 ? "entry" : "entries"}, {confirmed} confirmed, {people}{" "}
          {people === 1 ? "person" : "people"}
        </p>
        <div className="flex flex-wrap gap-2">
          <CopyButton key={addresses.join()} text={addresses.join(", ")} label="Copy emails" />
          <Button
            type="button"
            variant="outline"
            disabled={shown.length === 0}
            onClick={() => void exportShown()}
          >
            <Download /> Download Excel
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Input
          type="search"
          className="max-w-md bg-card"
          placeholder="Name, email, team or college"
          aria-label="Search registrations"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select
          aria-label="Show"
          className={cn(selectClass, "w-auto bg-card")}
          value={group}
          onChange={(event) => setGroup(event.target.value)}
        >
          <option value="all">All entries</option>
          <option value="confirmed">Confirmed</option>
          <option value="incomplete">Team incomplete</option>
          {groups.map((outcome) => (
            <option key={outcome} value={outcome}>
              {outcomeLabels[outcome]}
            </option>
          ))}
        </select>
      </div>
      {shown.length < entries.length ? (
        <p className="text-sm text-muted-foreground">
          Showing {shown.length} of {entries.length}. The Excel file and the copied emails cover
          only these.
        </p>
      ) : null}
      <ul className="space-y-3">
        {shown.map((entry) => (
          <li key={entry.id} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-navy">{entry.teamName ?? entry.members[0]?.name}</h2>
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <Moment at={entry.registeredAt} />
                {entry.latestResult ? <OutcomeBadge outcome={entry.latestResult.outcome} /> : null}
                <StatusBadge tone={entry.confirmed ? "good" : "warn"}>
                  {entry.confirmed ? "Confirmed" : "Team incomplete"}
                </StatusBadge>
              </div>
            </div>
            <ul className="mt-2 divide-y divide-border">
              {entry.members.map((member) => (
                <MemberRow
                  key={member.userId}
                  competitionId={competition.id}
                  entryId={entry.id}
                  member={member}
                />
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {shown.length === 0 ? <p className="text-muted-foreground">No registrations match.</p> : null}
    </div>
  );
}

function MemberRow({
  competitionId,
  entryId,
  member,
}: {
  competitionId: string;
  entryId: string;
  member: OrganiserEntryView["members"][number];
}) {
  const router = useRouter();
  const about = [member.institution, member.course, member.graduationYear]
    .filter(Boolean)
    .join(", ");
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-sm">
      <div className="min-w-0">
        <p className="font-medium">
          {member.name}
          {member.isLeader ? (
            <span className="font-normal text-muted-foreground"> · Leader</span>
          ) : null}
        </p>
        <p className="break-words text-muted-foreground">
          <a href={`mailto:${member.email}`} className="text-primary underline">
            {member.email}
          </a>
          {about ? ` · ${about}` : ""}
        </p>
      </div>
      <ConfirmButton
        label="Remove"
        variant="ghost"
        title={`Remove ${member.name}?`}
        description="They are taken out of this competition and get an email with your reason. A team left with too few members is out of the competition once registration has closed."
        confirmLabel="Remove"
        reasonLabel="Reason, shown to them"
        action={(reason) =>
          organiserRemoveMemberFn({
            data: { competitionId, entryId, userId: member.userId, reason },
          })
        }
        onDone={() => router.invalidate()}
      />
    </li>
  );
}
