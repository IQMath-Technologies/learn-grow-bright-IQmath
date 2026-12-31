import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmButton } from "@/components/platform/ConfirmButton";
import { Moment } from "@/components/platform/Moment";
import { Notice, Problem } from "@/components/platform/Notice";
import { OutcomeBadge } from "@/components/platform/status";
import { SubmissionContent } from "@/components/platform/SubmissionContent";
import { useAction } from "@/components/platform/use-action";
import { Button } from "@/components/ui/button";
import { loaded } from "@/lib/platform/guards";
import { getRoundDeskFn, publishResultsFn, setOutcomesFn } from "@/lib/platform/platform.functions";
import { outcomeLabels, type Outcome, type RoundDeskView } from "@/lib/platform/types";

export const Route = createFileRoute("/organise/competitions/$id/rounds/$roundId")({
  loader: async ({ params }) => loaded(await getRoundDeskFn({ data: { competitionId: params.id, roundId: params.roundId } })),
  component: RoundTab,
});

function RoundTab() {
  const { roundId } = Route.useParams();
  // A new round must not keep the entries ticked in the last one.
  return <RoundDesk key={roundId} />;
}

function RoundDesk() {
  const { desk, history } = Route.useLoaderData();
  const { id: competitionId, roundId } = Route.useParams();
  const router = useRouter();
  const { run, pending, problem } = useAction();
  const [ticked, setTicked] = useState<string[]>([]);
  const choices: Outcome[] = desk.isFinalRound ? ["winner", "runner_up", "out"] : ["through", "out"];
  const undecided = desk.entries.filter((entry) => !entry.outcome).map((entry) => entry.entryId);
  const unpublished = desk.publishedVersion > 0 && desk.entries.some((entry) => entry.outcome !== entry.publishedOutcome);
  const canPublish = !desk.publishProblem && (desk.publishedVersion === 0 || unpublished);

  const setOutcome = async (outcome: Outcome) => {
    const result = await run(setOutcomesFn({ data: { competitionId, roundId, entryIds: ticked, outcome } }));
    if (!result.ok) return;
    toast.success(`${ticked.length} ${ticked.length === 1 ? "entry" : "entries"} marked: ${outcomeLabels[outcome]}. Nobody sees it until you publish.`);
    setTicked([]);
    await router.invalidate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-navy">{desk.round.title}</h2>
          <p className="mt-1 text-muted-foreground">
            {desk.round.endsAt ? (
              <>
                Ends <Moment at={desk.round.endsAt} />
              </>
            ) : null}
          </p>
        </div>
        <ConfirmButton
          label={desk.publishedVersion > 0 ? "Publish corrected results" : "Publish results"}
          variant="default"
          destructive={false}
          disabled={!canPublish}
          title={desk.publishedVersion > 0 ? "Publish corrected results?" : "Publish these results?"}
          description={`Everyone in this round can see their own result, and ${desk.entries.length} ${desk.entries.length === 1 ? "entry gets" : "entries get"} an email. You can publish a correction later.`}
          confirmLabel="Publish"
          {...(desk.publishedVersion > 0 ? { reasonLabel: "What changed and why, shown to participants" } : {})}
          action={(reason) => publishResultsFn({ data: { competitionId, roundId, reason } })}
          onDone={async () => {
            toast.success("Results published.");
            await router.invalidate();
          }}
        />
      </div>
      {desk.publishedAt ? (
        <Notice tone={unpublished ? "warn" : "good"}>
          Results published <Moment at={desk.publishedAt} />.{unpublished ? " You have changes that are not published yet." : ""}
        </Notice>
      ) : null}
      {desk.publishProblem && (desk.publishedVersion === 0 || unpublished) ? <Notice>{desk.publishProblem}</Notice> : null}

      {desk.entries.length === 0 ? null : (
        <div className="sticky top-16 z-10 rounded-2xl border border-border bg-card p-3 shadow-lift">
          <div className="flex flex-wrap items-center gap-2">
            <label className="mr-2 flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-5"
                checked={ticked.length === desk.entries.length}
                onChange={(event) => setTicked(event.target.checked ? desk.entries.map((entry) => entry.entryId) : [])}
              />
              {ticked.length > 0 ? `${ticked.length} selected` : "Select all"}
            </label>
            {undecided.length > 0 && undecided.length < desk.entries.length ? (
              <Button type="button" variant="ghost" onClick={() => setTicked(undecided)}>
                Select {undecided.length} undecided
              </Button>
            ) : null}
            {choices.map((outcome) => (
              <Button key={outcome} type="button" variant="outline" disabled={pending || ticked.length === 0} onClick={() => void setOutcome(outcome)}>
                {outcomeLabels[outcome]}
              </Button>
            ))}
          </div>
          <Problem message={problem} className="mt-2" />
        </div>
      )}
      <ul className="space-y-4">
        {desk.entries.map((entry) => (
          <EntryCard
            key={entry.entryId}
            entry={entry}
            submissionRound={desk.round.kind === "submission"}
            ticked={ticked.includes(entry.entryId)}
            onTick={(on) => setTicked(on ? [...ticked, entry.entryId] : ticked.filter((id) => id !== entry.entryId))}
          />
        ))}
      </ul>
      {history.length > 1 ? (
        <section>
          <h3 className="text-lg font-semibold text-navy">Earlier versions</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {history.map((version) => (
              <li key={version.version}>
                Version {version.version}, <Moment at={version.publishedAt} />
                {version.reason ? `. ${version.reason}` : ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function EntryCard({
  entry,
  submissionRound,
  ticked,
  onTick,
}: {
  entry: RoundDeskView["entries"][number];
  submissionRound: boolean;
  ticked: boolean;
  onTick: (on: boolean) => void;
}) {
  return (
    <li className="rounded-2xl border border-border bg-card p-5 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-h-11 min-w-0 items-center gap-3">
          <input type="checkbox" className="size-5 shrink-0" checked={ticked} onChange={(event) => onTick(event.target.checked)} />
          <span className="min-w-0">
            <span className="block font-semibold text-navy">{entry.name}</span>
            {entry.members.length > 1 ? <span className="block text-sm text-muted-foreground">{entry.members.join(", ")}</span> : null}
          </span>
        </label>
        {entry.outcome ? <OutcomeBadge outcome={entry.outcome} /> : <span className="text-sm text-muted-foreground">No outcome yet</span>}
      </div>
      {entry.submission ? (
        <details className="mt-3 border-t border-border pt-3">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-navy">Submission</summary>
          <div className="mt-2">
            <SubmissionContent submission={entry.submission} />
          </div>
        </details>
      ) : submissionRound ? (
        <p className="mt-2 text-sm text-warn-ink">Nothing submitted</p>
      ) : null}
    </li>
  );
}
