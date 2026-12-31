import { useEffect, useState } from "react";
import { toast } from "sonner";

import { RequireAuth } from "@/components/app/RequireAuth";
import { Button } from "@/components/ui/button";
import type { Surface } from "@/lib/app-path";
import { usePushPath } from "@/lib/nav";
import { bankPath, candidateFromUser } from "@/lib/qb-client";
import { listPublishedQbTestsFn, startQbAttemptFn } from "@/lib/qb.functions";
import type { QbPublishedTest } from "@/lib/qb-types";
import { useSession } from "@/lib/session";

export function BankTestStart({ testId, surface = "public" }: { testId: string; surface?: Surface }) {
  return (
    <RequireAuth>
      <StartBody testId={testId} surface={surface} />
    </RequireAuth>
  );
}

function StartBody({ testId, surface }: { testId: string; surface: Surface }) {
  const { user } = useSession();
  const pushPath = usePushPath();
  const [test, setTest] = useState<QbPublishedTest | null>(null);

  useEffect(() => {
    void listPublishedQbTestsFn().then((tests) => {
      setTest(tests.find((entry) => entry.id === testId) ?? null);
    });
  }, [testId]);

  if (!user) return null;
  if (!test) {
    return <p className="container-page py-8 text-sm text-muted-foreground">This test is not available.</p>;
  }

  return (
    <div className="container-page py-6 lg:py-8">
      <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">{test.name}</h1>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-navy">
        <span>{test.sectionName}</span>
        <span>{test.questionCount} questions</span>
        <span>{test.durationMinutes} minutes</span>
        <span>Pass mark {test.passPercent}%</span>
      </p>
      <p className="mt-3 max-w-[36rem] text-pretty text-muted-foreground">
        Questions are shuffled for this attempt. Unanswered questions count as wrong. The timer continues if you refresh.
      </p>
      <Button
        type="button"
        size="xl"
        className="mt-6"
        onClick={() => {
          void startQbAttemptFn({ data: { testId, candidate: candidateFromUser(user) } })
            .then((result) => {
              if (result.submitted) {
                pushPath(bankPath(`/practice/bank/result/${result.attemptId}`, surface));
                return;
              }
              pushPath(bankPath(`/practice/bank/attempt/${result.attemptId}`, surface));
            })
            .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not start the test."));
        }}
      >
        Start or continue
      </Button>
    </div>
  );
}
