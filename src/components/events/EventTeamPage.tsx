import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { AppLink } from "@/components/common/AppLink";
import { FactGrid } from "@/components/common/DetailParts";
import { FormPage } from "@/components/common/FormPage";
import { ItemPlaceholder } from "@/components/common/Placeholders";
import { Field } from "@/components/platform/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CatalogItem } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-context";
import { eventGuideFor } from "@/lib/event-guide";
import { eventDetailHref, eventSubmitHref } from "@/lib/event-kinds";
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
    return <ItemPlaceholder />;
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
        <EmptyState
          title="Sign in to manage a team"
          note="Team setup is saved to your learner account."
        />
      </div>
    );
  }

  const registration = registrationFor(item.id, user.email);
  const guide = eventGuideFor(item.slug, item, content.eventGuides);
  const team = revision >= 0 ? teamForUser(item.id, user.email) : null;

  if (!registration) {
    return (
      <div className="container-page py-16">
        <EmptyState
          title="Register first"
          note="Create a team after your hackathon registration is saved."
        />
      </div>
    );
  }

  return (
    <FormPage
      title={team ? team.name : "Create your team"}
      intro={
        <p>
          For {item.title}. A team has {guide.minTeam} to {guide.maxTeam} members.
        </p>
      }
      back={{ href: eventDetailHref(item, "app"), label: item.title }}
      aside={
        <FactGrid
          facts={[
            ["Registration ID", registration.id],
            ...(team ? [["Team ID", team.id] as const] : []),
          ]}
        />
      }
    >
      {team ? (
        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-semibold text-navy">Members</h2>
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {team.members.map((member) => (
                <li key={member.email} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-navy">{member.name}</p>
                    <p className="text-sm wrap-anywhere text-muted-foreground">{member.email}</p>
                  </div>
                  <p className="shrink-0 text-sm text-muted-foreground capitalize">
                    {member.status}
                  </p>
                </li>
              ))}
            </ul>
          </section>
          {team.leaderEmail === user.email ? (
            <form
              className="space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                if (team.members.length >= guide.maxTeam) {
                  toast.error("This team already has the maximum number of members.");
                  return;
                }
                saveTeam({
                  ...team,
                  members: [
                    ...team.members,
                    {
                      email: inviteEmail.trim().toLowerCase(),
                      name: inviteName.trim() || inviteEmail,
                      status: "invited",
                    },
                  ],
                });
                setInviteEmail("");
                setInviteName("");
                setRevision((value) => value + 1);
                toast.success(
                  "Invitation saved. The member can accept after signing in with that email.",
                );
              }}
            >
              <h2 className="text-2xl font-semibold text-navy">Invite a member</h2>
              <Field label="Name" optional>
                {(control) => (
                  <Input
                    {...control}
                    value={inviteName}
                    onChange={(event) => setInviteName(event.target.value)}
                  />
                )}
              </Field>
              <Field label="Email">
                {(control) => (
                  <Input
                    {...control}
                    value={inviteEmail}
                    onChange={(event) => setInviteEmail(event.target.value)}
                    required
                  />
                )}
              </Field>
              <Button type="submit" size="xl" variant="outline">
                Invite member
              </Button>
            </form>
          ) : null}
          {team.members.some(
            (member) => member.email === user.email && member.status === "invited",
          ) ? (
            <Button
              type="button"
              size="xl"
              onClick={() => {
                saveTeam({
                  ...team,
                  members: team.members.map((member) =>
                    member.email === user.email
                      ? { ...member, status: "accepted", name: user.name }
                      : member,
                  ),
                });
                setRevision((value) => value + 1);
                toast.success("Invitation accepted.");
              }}
            >
              Accept invitation
            </Button>
          ) : null}
          <Button asChild size="xl">
            <AppLink href={eventSubmitHref(item, "app")}>Open submission portal</AppLink>
          </Button>
        </div>
      ) : (
        <form
          className="space-y-5"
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
          <Field label="Team name">
            {(control) => (
              <Input
                {...control}
                value={teamName}
                onChange={(event) => setTeamName(event.target.value)}
                required
              />
            )}
          </Field>
          <Button type="submit" size="xl">
            Create team
          </Button>
        </form>
      )}
    </FormPage>
  );
}
