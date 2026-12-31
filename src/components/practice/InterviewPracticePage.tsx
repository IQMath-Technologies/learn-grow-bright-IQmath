import { toast } from "sonner";

import { EmptyState } from "@/components/app/EmptyState";
import { InterviewDesk } from "@/components/practice/InterviewDesk";
import { ItemDetails, ItemPage, ItemSection } from "@/components/practice/ItemPage";
import { PracticeProgress } from "@/components/practice/PracticeProgress";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/lib/activity";
import { appCatalogPath, sectionHref, type Surface } from "@/lib/app-path";
import { loginPath } from "@/lib/auth-path";
import { getItem } from "@/lib/catalog-index";
import { hasPlusPlan } from "@/lib/plans";
import { interviewBookingId, standaloneInterviews } from "@/lib/hiring-data";
import { usePushPath } from "@/lib/nav";
import { useSession } from "@/lib/session";

export function InterviewPracticePage({
  slug,
  surface = "public",
}: {
  slug: string;
  surface?: Surface;
}) {
  const item = getItem("mock-interview", slug);
  const interview = standaloneInterviews[slug];
  const { user } = useSession();
  const { state, enroll } = useActivity();
  const pushPath = usePushPath();

  if (!item || !interview) {
    return (
      <div className="container-page py-8 lg:py-12">
        <EmptyState title="Interview not found" note="It may have been taken down, or the address has a typing mistake." />
      </div>
    );
  }

  const resultId = interviewBookingId("standalone", slug);
  const paidLocked = item.priceInr > 0 && !hasPlusPlan(user?.plan) && !state.enrolled.includes(item.id);

  const unlock = () => {
    if (!user) {
      pushPath(loginPath(appCatalogPath(`/practice/interviews/${slug}`)));
      return;
    }
    enroll(item.id, item.title);
    toast.success("Sample checkout complete. Razorpay keys are not connected yet.");
  };

  const inWorkspace = surface === "app" && Boolean(user);
  const action = () => {
    if (paidLocked) {
      return (
        <Button type="button" size="xl" onClick={unlock}>
          {user ? "Unlock and continue" : "Sign in to book"}
        </Button>
      );
    }
    if (inWorkspace) return null;
    const workspace = appCatalogPath(`/practice/interviews/${slug}`);
    return (
      <Button type="button" size="xl" onClick={() => pushPath(user ? workspace : loginPath(workspace))}>
        {user ? "Open in workspace" : "Sign in to schedule"}
      </Button>
    );
  };

  return (
    <ItemPage
      item={item}
      title={item.title}
      back={{ href: sectionHref("/practice/interviews", surface), label: "Mock Interviews" }}
      facts={[
        ["Questions", interview.prompts.length],
        ["Time", `${interview.minutes} minutes`],
        ["Topic", item.category],
        ["Level", item.level],
        ["Price", item.priceInr === 0 ? "Free" : `₹${item.priceInr}`],
      ]}
      action={action()}
      note={paidLocked ? "Unlock it first, then choose a slot." : null}
    >
      {inWorkspace && !paidLocked ? (
        <InterviewDesk
          title={interview.title}
          bookingId={resultId}
          resultId={resultId}
          prompts={interview.prompts}
          minutes={interview.minutes}
          lockedReason=""
          hideTitle
          onDone={() => undefined}
        />
      ) : null}
      <ItemSection title="How it works">
        <ol className="list-decimal space-y-2 pl-5">
          <li>Choose a slot and save it.</li>
          <li>Start the interview. Your camera turns on and stays on while you answer.</li>
          <li>Answer {interview.prompts.length} questions in your own words, then submit to get your report.</li>
        </ol>
      </ItemSection>
      <ItemDetails item={item} />
      {user ? (
        <PracticeProgress
          testResults={[]}
          interviewResults={state.results.filter((result) => result.testId === resultId)}
          skills={[{ title: "Resume Builder", href: "/resources/resume" }]}
          learnHref={appCatalogPath}
          only="interviews"
        />
      ) : null}
    </ItemPage>
  );
}
