import { AdminField } from "@/components/admin/AdminField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CourseQuizQuestion, CourseSession } from "@/lib/course-modules";

function blankQuestion(): CourseQuizQuestion {
  return { id: crypto.randomUUID(), prompt: "", options: ["", "", "", ""], answer: 0 };
}

export function CourseSessionEditor({
  session,
  onChange,
  onRemove,
}: {
  session: CourseSession;
  onChange: (session: CourseSession) => void;
  onRemove: () => void;
}) {
  const updateQuestion = (index: number, patch: Partial<CourseQuizQuestion>) => {
    onChange({
      ...session,
      quiz: session.quiz.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question,
      ),
    });
  };

  return (
    <div className="space-y-2 rounded-lg border border-border p-4">
      <AdminField label="Recorded session title">
        <Input value={session.title} onChange={(event) => onChange({ ...session, title: event.target.value })} />
      </AdminField>
      <AdminField label="Session explanation">
        <Textarea
          value={session.explanation}
          onChange={(event) => onChange({ ...session, explanation: event.target.value })}
        />
      </AdminField>
      <AdminField label="Recorded session URL">
        <Input
          value={session.videoUrl}
          onChange={(event) => onChange({ ...session, videoUrl: event.target.value })}
          placeholder="YouTube or Google Drive"
        />
      </AdminField>
      <p className="text-sm font-medium text-navy">Quiz</p>
      {session.quiz.map((question, index) => (
        <div key={question.id} className="space-y-2 rounded-xl border border-border p-2">
          <AdminField label="Question">
            <Textarea value={question.prompt} onChange={(event) => updateQuestion(index, { prompt: event.target.value })} />
          </AdminField>
          {question.options.map((option, optionIndex) => (
            <AdminField key={`${question.id}-${optionIndex}`} label={`Option ${optionIndex + 1}`}>
              <Input
                value={option}
                onChange={(event) =>
                  updateQuestion(index, {
                    options: question.options.map((entry, entryIndex) =>
                      entryIndex === optionIndex ? event.target.value : entry,
                    ),
                  })
                }
              />
            </AdminField>
          ))}
          <AdminField label="Correct option">
            <Input
              value={String(question.answer + 1)}
              onChange={(event) => updateQuestion(index, { answer: Math.max(0, Number(event.target.value) - 1) })}
              placeholder="1 to 4"
            />
          </AdminField>
          <Button
            type="button"
            variant="outline"
            onClick={() => onChange({ ...session, quiz: session.quiz.filter((_, quizIndex) => quizIndex !== index) })}
          >
            Remove question
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => onChange({ ...session, quiz: [...session.quiz, blankQuestion()] })}>
          Add quiz question
        </Button>
        <Button type="button" variant="outline" onClick={onRemove}>
          Remove recorded session
        </Button>
      </div>
    </div>
  );
}
