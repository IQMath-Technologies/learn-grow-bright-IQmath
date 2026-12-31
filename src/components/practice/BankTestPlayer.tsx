import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { RequireAuth } from "@/components/app/RequireAuth";
import { TextPlaceholder } from "@/components/common/Placeholders";
import { Button } from "@/components/ui/button";
import type { Surface } from "@/lib/app-path";
import { formatClock } from "@/lib/mcq-data";
import { usePushPath } from "@/lib/nav";
import { bankPath } from "@/lib/qb-client";
import { getQbAttemptPlayerFn, saveQbAttemptAnswerFn, submitQbAttemptFn } from "@/lib/qb.functions";
import type { QbAttemptPlayer } from "@/lib/qb-types";
import { useSession } from "@/lib/session";

export function BankTestPlayer({ attemptId, surface = "public" }: { attemptId: string; surface?: Surface }) {
  return (
    <RequireAuth>
      <PlayerBody attemptId={attemptId} surface={surface} />
    </RequireAuth>
  );
}

function PlayerBody({ attemptId, surface }: { attemptId: string; surface: Surface }) {
  const { user } = useSession();
  const pushPath = usePushPath();
  const [attempt, setAttempt] = useState<QbAttemptPlayer | null>(null);
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [confirm, setConfirm] = useState(false);

  const userId = user?.id;
  const userName = user?.name;
  const userEmail = user?.email;

  useEffect(() => {
    if (!userId || !userName || !userEmail) return;
    const candidate = { id: userId, name: userName, email: userEmail };
    void getQbAttemptPlayerFn({ data: { attemptId, candidate } })
      .then(setAttempt)
      .catch((caught: unknown) => {
        const message = caught instanceof Error ? caught.message : "Could not open the attempt.";
        toast.error(message);
        if (message.includes("submitted")) pushPath(bankPath(`/practice/bank/result/${attemptId}`, surface));
      });
  }, [attemptId, pushPath, surface, userEmail, userId, userName]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const left = useMemo(() => {
    if (!attempt) return 0;
    return Math.max(0, Math.floor((new Date(attempt.endsAt).getTime() - now) / 1000));
  }, [attempt, now]);

  useEffect(() => {
    if (!attempt || !userId || !userName || !userEmail || left > 0) return;
    const candidate = { id: userId, name: userName, email: userEmail };
    void submitQbAttemptFn({ data: { attemptId, candidate } }).then(() => {
      pushPath(bankPath(`/practice/bank/result/${attemptId}`, surface));
    });
  }, [attempt, attemptId, left, pushPath, surface, userEmail, userId, userName]);

  if (!user || !userId || !userName || !userEmail) return null;
  const candidate = { id: userId, name: userName, email: userEmail };
  if (!attempt) return <TextPlaceholder />;
  const question = attempt.questions[index];
  if (!question) return null;

  return (
    <div className="container-page py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-navy">{attempt.testName}</h1>
        <p className="font-semibold text-navy">{formatClock(left)}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {attempt.questions.map((entry, questionIndex) => (
          <button
            key={entry.id}
            type="button"
            className={`size-11 rounded-lg text-sm ${
              questionIndex === index
                ? "bg-navy text-navy-foreground"
                : entry.selectedOptionId
                  ? "bg-primary-soft text-primary"
                  : "bg-muted text-navy"
            }`}
            onClick={() => setIndex(questionIndex)}
          >
            {questionIndex + 1}
          </button>
        ))}
      </div>
      <section className="mt-4 rounded-2xl border border-border bg-card p-5 lg:p-6">
        <p className="text-lg font-semibold text-navy">{question.prompt}</p>
        <div className="mt-4 space-y-3">
          {question.options.map((option) => (
            <label key={option.id} className="flex min-h-11 items-center gap-3 rounded-xl border border-border px-4">
              <input
                type="radio"
                name={question.id}
                checked={question.selectedOptionId === option.id}
                onChange={() => {
                  void saveQbAttemptAnswerFn({
                    data: {
                      attemptId,
                      attemptQuestionId: question.id,
                      selectedOptionId: option.id,
                      candidate,
                    },
                  })
                    .then(() => {
                      // From the latest copy, so that two quick answers do not undo each other.
                      setAttempt((latest) =>
                        latest
                          ? {
                              ...latest,
                              questions: latest.questions.map((entry) =>
                                entry.id === question.id ? { ...entry, selectedOptionId: option.id } : entry,
                              ),
                            }
                          : latest,
                      );
                    })
                    .catch((caught: unknown) =>
                      toast.error(caught instanceof Error ? caught.message : "Could not save the answer."),
                    );
                }}
              />
              {option.text}
            </label>
          ))}
        </div>
      </section>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={index >= attempt.questions.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          Next
        </Button>
        <Button type="button" onClick={() => setConfirm(true)}>
          Submit
        </Button>
      </div>
      {confirm ? (
        <div className="mt-4 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm text-navy">Submit this test now? Unanswered questions will count as wrong.</p>
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              onClick={() => {
                void submitQbAttemptFn({ data: { attemptId, candidate } })
                  .then(() => pushPath(bankPath(`/practice/bank/result/${attemptId}`, surface)))
                  .catch((caught: unknown) =>
                    toast.error(caught instanceof Error ? caught.message : "Could not submit the test."),
                  );
              }}
            >
              Confirm submit
            </Button>
            <Button type="button" variant="outline" onClick={() => setConfirm(false)}>
              Keep going
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
