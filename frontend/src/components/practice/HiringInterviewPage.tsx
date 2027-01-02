import { ArrowLeft } from "lucide-react";

import { InterviewDesk } from "@/components/practice/InterviewDesk";
import { AppLink } from "@/components/common/AppLink";
import { useActivity } from "@/lib/activity";
import { hiringResultId, hiringRound, hiringTrack, interviewBookingId, interviewPrompts } from "@/lib/hiring-data";
import { previousRoundsCleared } from "@/lib/hiring-progress";
import { usePushPath } from "@/lib/nav";

export function HiringInterviewPage({ slug, roundId }: { slug: string; roundId: string }) {
  const track = hiringTrack(slug);
  const round = hiringRound(slug, roundId);
  const { state } = useActivity();
  const pushPath = usePushPath();

  if (!track || !round || round.kind !== "interview") {
    return <p className="container-page py-8">This sample interview round was not found.</p>;
  }

  const lockedReason = previousRoundsCleared(state.results, slug, roundId)
    ? ""
    : "Clear the previous rounds before scheduling this mock interview.";

  return (
    <div className="container-page pt-2 pb-12 lg:pt-4">
      <AppLink
        href={`/dashboard/catalog/practice/hiring/${slug}`}
        className="mb-2 -ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-sm text-muted-foreground hover:text-navy"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {track.title}
      </AppLink>
      <InterviewDesk
        title={round.title}
        bookingId={interviewBookingId(slug, roundId)}
        resultId={hiringResultId(slug, roundId)}
        prompts={interviewPrompts(slug, roundId)}
        minutes={round.minutes}
        lockedReason={lockedReason}
        onDone={() => pushPath(`/dashboard/catalog/practice/hiring/${slug}`)}
      />
    </div>
  );
}
