import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { CourseQuizQuestion } from "@/lib/content-store";

export function CourseQuizPanel({
  questions,
  onChecked,
}: {
  questions: CourseQuizQuestion[];
  onChecked?: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const score = questions.filter((question) => answers[question.id] === question.answer).length;

  if (questions.length === 0) {
    return <p className="rounded-xl border border-border p-3 text-sm">No quiz questions saved yet.</p>;
  }

  return (
    <div className="space-y-3">
      {questions.map((question, index) => (
        <fieldset key={question.id} className="rounded-xl border border-border p-3">
          <legend className="px-1 text-sm font-semibold text-navy">
            {index + 1}. {question.prompt}
          </legend>
          <div className="mt-2 space-y-1">
            {question.options.map((option, optionIndex) => (
              <label key={`${question.id}-${optionIndex}`} className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="radio"
                  name={question.id}
                  checked={answers[question.id] === optionIndex}
                  onChange={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                />
                {option}
              </label>
            ))}
          </div>
          {checked ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {answers[question.id] === question.answer ? "Correct." : `Answer: ${question.options[question.answer] ?? ""}`}
            </p>
          ) : null}
        </fieldset>
      ))}
      <Button
        type="button"
        onClick={() => {
          setChecked(true);
          onChecked?.();
        }}
      >
        Check answers
      </Button>
      {checked ? (
        <p className="text-sm font-medium text-navy">
          Score: {score} / {questions.length}
        </p>
      ) : null}
    </div>
  );
}
