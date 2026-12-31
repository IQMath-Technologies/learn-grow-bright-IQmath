import { useEffect, useState } from "react";
import { toast } from "sonner";

import { TextPlaceholder } from "@/components/common/Placeholders";
import { RequireAuth } from "@/components/app/RequireAuth";
import { AppLink } from "@/components/common/AppLink";
import type { Surface } from "@/lib/app-path";
import { bankPath } from "@/lib/qb-client";
import { getQbAttemptResultFn, listOwnQbAttemptsFn } from "@/lib/qb.functions";
import type { QbAttemptResult, QbAttemptSummary } from "@/lib/qb-types";
import { useSession } from "@/lib/session";

export function BankTestResult({ attemptId, surface = "public" }: { attemptId: string; surface?: Surface }) {
  return (
    <RequireAuth>
      <ResultBody attemptId={attemptId} surface={surface} />
    </RequireAuth>
  );
}

function ResultBody({ attemptId, surface }: { attemptId: string; surface: Surface }) {
  const { user } = useSession();
  const [result, setResult] = useState<QbAttemptResult | null>(null);
  const [history, setHistory] = useState<QbAttemptSummary[]>([]);

  const userId = user?.id;
  const userName = user?.name;
  const userEmail = user?.email;

  useEffect(() => {
    if (!userId || !userName || !userEmail) return;
    const candidate = { id: userId, name: userName, email: userEmail };
    void getQbAttemptResultFn({ data: { attemptId, candidate } })
      .then(setResult)
      .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not load the result."));
    void listOwnQbAttemptsFn({ data: candidate }).then(setHistory);
  }, [attemptId, userEmail, userId, userName]);

  if (!result) return <TextPlaceholder />;

  return (
    <div className="container-page py-6 lg:py-8">
      <h1 className="text-3xl font-semibold text-balance text-navy lg:text-4xl">{result.testName}</h1>
      <p className="mt-2 text-muted-foreground">{result.sectionName}</p>
      <p className="mt-6 text-4xl font-semibold text-navy">{result.percentage.toFixed(2)}%</p>
      <p className="mt-1 text-navy">
        {result.score} correct out of {result.total}. {result.passed ? "Pass" : "Fail"}, pass mark {result.passPercent}%
      </p>
      {result.showAnswers ? (
        <ol className="mt-6 space-y-4">
          {result.questions.map((question, index) => (
            <li key={question.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
              <p className="font-semibold text-navy">
                {index + 1}. {question.prompt}
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {question.options.map((option) => (
                  <li key={option.id} className={option.isCorrect ? "font-semibold text-brand-green-ink" : "text-muted-foreground"}>
                    {option.selected ? "Your answer: " : ""}
                    {option.text}
                    {option.isCorrect ? " (correct)" : ""}
                  </li>
                ))}
              </ul>
              {question.unanswered ? <p className="mt-2 text-sm text-muted-foreground">Unanswered</p> : null}
              {question.explanation ? <p className="mt-2 text-sm text-muted-foreground">{question.explanation}</p> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">Answers are hidden for this test.</p>
      )}
      <section className="mt-8 lg:mt-12">
        <h2 className="text-2xl font-semibold text-navy">Past attempts</h2>
        <ul className="mt-2 space-y-2 text-sm">
          {history
            .filter((entry) => entry.status === "submitted")
            .map((entry) => (
              <li key={entry.id}>
                <AppLink href={bankPath(`/practice/bank/result/${entry.id}`, surface)} className="inline-flex min-h-11 items-center text-navy underline underline-offset-4 lg:min-h-8">
                  {entry.testName}: {entry.percentage ?? 0}%
                </AppLink>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
