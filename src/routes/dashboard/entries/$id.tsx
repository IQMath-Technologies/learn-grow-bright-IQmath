import { createFileRoute, useHydrated, useLocation, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Done } from "@/components/common/Done";
import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { Moment } from "@/components/platform/Moment";
import { Notice } from "@/components/platform/Notice";
import { AccountPage } from "@/components/platform/PageShell";
import { RoundPanel } from "@/components/platform/RoundPanel";
import { PhaseBadge } from "@/components/platform/status";
import { TeamPanel } from "@/components/platform/TeamPanel";
import { loaded, requireAccount } from "@/lib/platform/guards";
import { getMyEntryFn, leaveEntryFn } from "@/lib/platform/platform.functions";
import type { EntryView } from "@/lib/platform/types";
import { pageTitle } from "@/lib/site-config";

export const Route = createFileRoute("/dashboard/entries/$id")({
  beforeLoad: requireAccount,
  loader: async ({ params }) => loaded(await getMyEntryFn({ data: { entryId: params.id } })),
  head: ({ loaderData }) => ({ meta: [{ title: pageTitle(loaderData?.competition.title ?? "Your entry") }] }),
  component: EntryPage,
});

function Registered({ entry }: { entry: EntryView }) {
  const { competition, membersNeeded } = entry;
  const first = entry.rounds.find((round) => round.startsAt && round.timing === "before");
  if (!entry.confirmed) {
    return (
      <Done title="Your team is registered">
        <p>
          Next, invite {membersNeeded} more {membersNeeded === 1 ? "person" : "people"}
          {competition.registrationClosesAt ? (
            <>
              {" "}
              by <Moment at={competition.registrationClosesAt} />
            </>
          ) : null}
          . Your place is confirmed once they join.
        </p>
      </Done>
    );
  }
  return (
    <Done title="You're registered">
      <p>
        {first?.startsAt ? (
          <>
            {first.title} opens <Moment at={first.startsAt} />. Everything you need will be on this page.
          </>
        ) : (
          "Everything you need for the competition is on this page."
        )}
      </p>
    </Done>
  );
}

/** Good news belongs at the top of the page, not inside the round it came from. */
function GoodResult({ entry }: { entry: EntryView }) {
  const at = entry.rounds.findLastIndex((round) => round.result);
  const outcome = entry.rounds[at]?.result?.outcome;
  const next = entry.rounds[at + 1];
  const us = entry.members.length > 1 ? "Your team" : "You";
  if (outcome === "winner") return <Done title={`${us} won`}>Congratulations. If you have questions, contact the organiser.</Done>;
  if (outcome === "runner_up") return <Done title={us === "You" ? "You are a runner-up" : "Your team is a runner-up"}>Congratulations on your place.</Done>;
  if (outcome !== "through" || !next || next.timing === "after") return null;
  return (
    <Done title={us === "You" ? "You are through to the next round" : "Your team is through to the next round"}>
      <p>
        {next.title} {next.timing === "open" ? "is open now" : "comes next"}
        {next.timing === "before" && next.startsAt ? (
          <>
            {" and opens "}
            <Moment at={next.startsAt} />
          </>
        ) : null}
        .
      </p>
    </Done>
  );
}

function EntryPage() {
  // The server cannot see this mark, so it counts only once the page is running in the browser.
  const hydrated = useHydrated();
  const marked = useLocation({ select: (location) => location.state.justRegistered === true });
  const [sentRound, setSentRound] = useState<string | null>(null);
  const justRegistered = hydrated && marked && !sentRound;
  const entry = Route.useLoaderData();
  const router = useRouter();
  const { competition } = entry;
  const teamEvent = competition.maxTeamSize > 1;
  const alone = entry.members.length === 1;

  return (
    <AccountPage
      back={{ href: "/dashboard/entries", label: "My entries" }}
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
        ) : justRegistered && competition.phase === "open" ? (
          <Registered entry={entry} />
        ) : entry.rounds.some((round) => round.result && round.result.outcome !== "out") && !sentRound ? (
          <GoodResult entry={entry} />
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
                justSent={sentRound === round.id}
                onSent={() => setSentRound(round.id)}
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
                doneText={alone ? `You are out of ${competition.title}.` : "You left the team."}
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
