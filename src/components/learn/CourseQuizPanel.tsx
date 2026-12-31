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
    return <p className="text-muted-foreground">No quiz questions saved yet.</p>;
  }

  return (
    <div className="max-w-[40rem] space-y-8">
      {questions.map((question, index) => (
        <fieldset key={question.id}>
          <legend className="text-lg font-semibold text-navy">
            {index + 1}. {question.prompt}
          </legend>
          <div className="mt-3 space-y-2">
            {question.options.map((option, optionIndex) => (
              <label key={`${question.id}-${optionIndex}`} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-border bg-card px-4 py-2 has-checked:border-navy">
                <input
                  type="radio"
                  className="size-4 shrink-0 accent-primary"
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
        size="xl"
        onClick={() => {
          setChecked(true);
          onChecked?.();
        }}
      >
        Check answers
      </Button>
      {checked ? (
        <p className="text-lg font-semibold text-navy">
          You got {score} of {questions.length} right.
        </p>
      ) : null}
    </div>
  );
}
