import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { AppLink } from "@/components/common/AppLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CatalogItem } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { eventGuideFor } from "@/lib/event-guide";
import { eventSubmitHref } from "@/lib/event-kinds";
import { registrationFor, saveRegistration, saveTeam, teamForUser } from "@/lib/event-registration";
import { useSession } from "@/lib/session";
import { useEventClient } from "@/lib/use-event-client";

export function EventTeamPage({ item }: { item: CatalogItem | undefined }) {
  const { user } = useSession();
  const { content } = useCatalog();
  const { ready } = useEventClient();
  const [teamName, setTeamName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [revision, setRevision] = useState(0);

  if (!ready) {
    return <p className="container-page py-8 text-sm text-muted-foreground">Loading team…</p>;
  }
  if (!item || item.kind !== "hackathon") {
    return (
      <div className="container-page py-16">
        <EmptyState title="Team page unavailable" note="Open a hackathon after registration." />
      </div>
    );
  }
  if (!user) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Sign in to manage a team" note="Team setup is saved to your learner account." />
      </div>
    );
  }

  const registration = registrationFor(item.id, user.email);
  const guide = eventGuideFor(item.slug, item, content.eventGuides);
  const team = revision >= 0 ? teamForUser(item.id, user.email) : null;

  if (!registration) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Register first" note="Create a team after your hackathon registration is saved." />
      </div>
    );
  }

  return (
    <div className="container-page max-w-2xl py-6">
      <h1 className="font-display text-2xl font-bold text-navy">Team for {item.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Team size must stay between {guide.minTeam} and {guide.maxTeam}. Registration ID {registration.id}.
      </p>
      {team ? (
        <div className="mt-4 space-y-3 rounded-2xl border border-border bg-card p-4">
          <p className="font-semibold text-navy">
            {team.name} · {team.id}
          </p>
          <ul className="space-y-2 text-sm">
            {team.members.map((member) => (
              <li key={member.email}>
                {member.name} · {member.email} · {member.status}
              </li>
            ))}
          </ul>
          {team.leaderEmail === user.email ? (
            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (team.members.length >= guide.maxTeam) {
                  toast.error("This team already has the maximum number of members.");
                  return;
                }
                saveTeam({
                  ...team,
                  members: [...team.members, { email: inviteEmail.trim().toLowerCase(), name: inviteName.trim() || inviteEmail, status: "invited" }],
                });
                setInviteEmail("");
                setInviteName("");
                setRevision((value) => value + 1);
                toast.success("Invitation saved. The member can accept after signing in with that email.");
              }}
            >
              <Input value={inviteName} onChange={(event) => setInviteName(event.target.value)} placeholder="Member name" />
              <Input value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="Member email" required />
              <Button type="submit" className="rounded-full">
                Invite member
              </Button>
            </form>
          ) : null}
          {team.members.some((member) => member.email === user.email && member.status === "invited") ? (
            <Button
              type="button"
              className="rounded-full"
              onClick={() => {
                saveTeam({
                  ...team,
                  members: team.members.map((member) =>
                    member.email === user.email ? { ...member, status: "accepted", name: user.name } : member,
                  ),
                });
                setRevision((value) => value + 1);
                toast.success("Invitation accepted.");
              }}
            >
              Accept invitation
            </Button>
          ) : null}
          <Button asChild className="rounded-full">
            <AppLink href={eventSubmitHref(item, "app")}>Open submission portal</AppLink>
          </Button>
        </div>
      ) : (
        <form
          className="mt-4 space-y-3 rounded-2xl border border-border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const created = saveTeam({
              id: `TEAM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
              listingId: item.id,
              name: teamName.trim() || registration.answers["teamName"] || `${user.name} team`,
              leaderEmail: user.email,
              members: [{ email: user.email, name: user.name, status: "leader" }],
            });
            saveRegistration({ ...registration, teamId: created.id });
            setRevision((value) => value + 1);
            toast.success(`Team ${created.id} created.`);
          }}
        >
          <label className="block text-sm">
            Team name
            <Input className="mt-1" value={teamName} onChange={(event) => setTeamName(event.target.value)} required />
          </label>
          <Button type="submit" className="rounded-full">
            Create team
          </Button>
        </form>
      )}
    </div>
  );
}
