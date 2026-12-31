import { Check, ChevronRight, Lock } from "lucide-react";

import { EmptyState } from "@/components/app/EmptyState";
import { ItemDetails, ItemPage, ItemSection } from "@/components/practice/ItemPage";
import { PracticeProgress } from "@/components/practice/PracticeProgress";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import { appCatalogPath, sectionHref, type Surface } from "@/lib/app-path";
import { getItem } from "@/lib/catalog-index";
import { loginPath } from "@/lib/auth-path";
import { HIRING_PASS_PERCENT, hiringResultId, hiringTrack } from "@/lib/hiring-data";
import { hiringRoundQuestions } from "@/lib/hiring-questions";
import {
  nextOpenRound,
  previousRoundsCleared,
  resultsFor,
  roundCleared,
} from "@/lib/hiring-progress";
import { toast } from "sonner";

import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export function HiringTrackPage({
  slug,
  surface = "public",
}: {
  slug: string;
  surface?: Surface;
}) {
  const track = hiringTrack(slug);
  const item = getItem("hiring-track", slug);
  const { user } = useSession();
  const { state } = useActivity();
  const pushPath = usePushPath();
  const workspace = (path: string) => (surface === "app" || user ? appCatalogPath(path) : path);

  if (!track || !item) {
    return (
      <div className="container-page py-8 lg:py-12">
        <EmptyState title="Hiring track not found" note="It may have been taken down, or the address has a typing mistake." />
      </div>
    );
  }

  const tests = track.rounds.filter((round) => round.kind === "test");
  const interviews = track.rounds.filter((round) => round.kind === "interview");
  const testResults = tests.flatMap((round) => resultsFor(state.results, hiringResultId(slug, round.id)));
  const interviewResults = interviews.flatMap((round) =>
    resultsFor(state.results, hiringResultId(slug, round.id)),
  );
  const firstInterview = interviews[0];
  const interviewOpen =
    !user || surface !== "app" || !firstInterview
      ? true
      : previousRoundsCleared(state.results, slug, firstInterview.id);

  const openRound = (roundId: string, kind: "test" | "interview") => {
    const path =
      kind === "test"
        ? `/practice/hiring/${slug}/tests/${roundId}`
        : `/practice/hiring/${slug}/interviews/${roundId}`;
    if (!user) {
      pushPath(loginPath(path));
      return;
    }
    if (surface === "public") {
      pushPath(appCatalogPath(`/practice/hiring/${slug}`));
      return;
    }
    if (!previousRoundsCleared(state.results, slug, roundId)) {
      toast.error("Clear the previous rounds before this step.");
      return;
    }
    pushPath(path);
  };

  const takeMockTest = () => {
    const round = nextOpenRound(state.results, slug, "test") ?? tests[0];
    if (round) openRound(round.id, "test");
  };

  const takeMockInterview = () => {
    const round = nextOpenRound(state.results, slug, "interview") ?? interviews[0];
    if (round) openRound(round.id, "interview");
  };

  const practiceLabel = (readyLabel: string, signedOutLabel: string) => {
    if (!user) return signedOutLabel;
    if (surface === "public") return "Open in workspace";
    return readyLabel;
  };

  return (
    <ItemPage
      item={item}
      title={track.title}
      back={{ href: sectionHref("/practice/hiring", surface), label: "Placement Prep" }}
      facts={[
        ["Rounds", track.rounds.length],
        ["Tests", tests.length],
        ["Interviews", interviews.length],
        ["To clear a round", `${HIRING_PASS_PERCENT}% or more`],
        ["Price", item.priceInr === 0 ? "Free" : `₹${item.priceInr}`],
      ]}
      action={
        <>
          <Button type="button" size="xl" onClick={takeMockTest}>
            {practiceLabel("Take the next test", "Sign in to take a test")}
          </Button>
          <Button
            type="button"
            size="xl"
            variant="outline"
            disabled={Boolean(user && surface === "app" && !interviewOpen)}
            onClick={takeMockInterview}
          >
            {user && surface === "public" ? "Schedule an interview" : practiceLabel("Take the next interview", "Sign in to interview")}
          </Button>
        </>
      }
      note={user ? null : "Your results and progress appear here after you sign in."}
    >
      <section>
        <h2 className="text-2xl font-semibold text-navy">The hiring process, round by round</h2>
        <p className="mt-2 max-w-[40rem] text-pretty text-muted-foreground">
          Tests are timed and use the same format as your assessment. Interviews unlock after you clear the rounds before them.
        </p>
        <ol className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
          {track.rounds.map((round, index) => {
            const cleared = roundCleared(state.results, slug, round.id);
            const locked = Boolean(user && surface === "app" && !previousRoundsCleared(state.results, slug, round.id));
            return (
              <li key={round.id}>
                <button
                  type="button"
                  className="flex min-h-18 w-full cursor-pointer items-center gap-4 px-4 py-3 text-left hover:bg-accent disabled:cursor-default disabled:hover:bg-transparent sm:px-5"
                  disabled={locked}
                  onClick={() => openRound(round.id, round.kind)}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                      cleared ? "bg-brand-green text-navy" : "bg-secondary text-navy",
                    )}
                  >
                    {cleared ? <Check className="size-4" aria-hidden="true" /> : index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-navy">{round.title}</span>
                    <span className="block text-sm text-muted-foreground">
                      {round.kind === "test"
                        ? `Test, ${hiringRoundQuestions(slug, round.id).length} questions, ${round.minutes} minutes`
                        : `Interview, ${round.minutes} minutes`}
                    </span>
                  </span>
                  {cleared ? <span className="text-sm text-brand-green-ink">Cleared</span> : null}
                  {locked ? (
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Lock className="size-4" aria-hidden="true" />
                      Clear round {index} first
                    </span>
                  ) : (
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      <ItemSection title="Companies that hire for this role">
        <ul className="flex flex-wrap gap-2">
          {track.employers.map((employer) => (
            <li key={employer} className="rounded-sm bg-secondary px-3 py-1.5 text-sm text-navy">
              {employer}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm">These are sample kinds of employer, not named companies.</p>
      </ItemSection>
      <ItemDetails item={item} />
      {user ? (
        <PracticeProgress testResults={testResults} interviewResults={interviewResults} skills={track.skills} learnHref={workspace} />
      ) : null}
    </ItemPage>
  );
}
