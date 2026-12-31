import { createFileRoute, useRouter } from "@tanstack/react-router";

import { AppLink } from "@/components/common/AppLink";
import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { Moment } from "@/components/platform/Moment";
import { Notice } from "@/components/platform/Notice";
import { AccountPage } from "@/components/platform/PageShell";
import { RoundPanel } from "@/components/platform/RoundPanel";
import { PhaseBadge } from "@/components/platform/status";
import { TeamPanel } from "@/components/platform/TeamPanel";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { getMyEntryFn, leaveEntryFn } from "@/lib/platform/platform.functions";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/dashboard/entries/$id")({
  beforeLoad: requireAccount,
  loader: async ({ params }) => loaded(await getMyEntryFn({ data: { entryId: params.id } })),
  head: ({ loaderData }) => ({ meta: [{ title: pageTitle(loaderData?.competition.title ?? "Your entry") }] }),
  component: EntryPage,
});

function EntryPage() {
  const entry = Route.useLoaderData();
  const router = useRouter();
  const { competition } = entry;
  const teamEvent = competition.maxTeamSize > 1;
  const alone = entry.members.length === 1;

  return (
    <AccountPage
      back={{ href: "/dashboard", label: "My entries" }}
      title={competition.title}
      intro={
        <div className="flex flex-wrap items-center gap-3">
          <PhaseBadge phase={competition.phase} />
          <AppLink href={`/competitions/${competition.slug}`} className="inline-flex min-h-11 items-center text-sm text-navy underline underline-offset-4">
            Competition page
          </AppLink>
        </div>
      }
    >
      <div className="space-y-6">
        {competition.status === "cancelled" || competition.status === "removed" ? (
          <Notice tone="bad">
            {competition.status === "cancelled" ? "The organiser cancelled this competition." : "This competition was taken down."}
            {competition.statusReason ? ` Reason: ${competition.statusReason}` : ""}
          </Notice>
        ) : entry.confirmed ? (
          competition.phase === "ended" ? null : <Notice tone="good">Your registration is confirmed.</Notice>
        ) : competition.phase === "closed" || competition.phase === "ended" ? (
          <Notice tone="bad">
            Your team was not entered. It needed at least {competition.minTeamSize} members when registration closed. If this looks wrong, ask the
            organiser.
          </Notice>
        ) : (
          <Notice tone="warn">
            Not confirmed yet. Your team needs {entry.membersNeeded} more {entry.membersNeeded === 1 ? "member" : "members"}
            {competition.registrationClosesAt ? (
              <>
                {" "}
                by <Moment at={competition.registrationClosesAt} />
              </>
            ) : null}
            .
          </Notice>
        )}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
          <div className="space-y-6">
            {entry.rounds.map((round, index) => (
              <RoundPanel
                key={`${round.id}-${round.submission?.version ?? 0}`}
                entryId={entry.id}
                round={round}
                number={index + 1}
                live={competition.status === "published"}
                confirmed={entry.confirmed}
              />
            ))}
          </div>
          <div className="space-y-6">
            {teamEvent ? <TeamPanel entry={entry} /> : null}
            {entry.canChangeTeam ? (
              <ConfirmButton
                label={alone ? "Withdraw your entry" : "Leave the team"}
                title={alone ? "Withdraw from this competition?" : "Leave this team?"}
                description={
                  alone
                    ? "Your registration is removed. You can register again while registration is open."
                    : entry.isLeader
                      ? "The member who joined first after you becomes the leader. You can register again while registration is open."
                      : "You can join another team or register again while registration is open."
                }
                confirmLabel={alone ? "Withdraw" : "Leave"}
                action={() => leaveEntryFn({ data: { entryId: entry.id } })}
                onDone={async () => {
                  await router.navigate({ to: "/dashboard" });
                }}
              />
            ) : null}
          </div>
        </div>
      </div>
    </AccountPage>
  );
}
