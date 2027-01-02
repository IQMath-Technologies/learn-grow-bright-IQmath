import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminField } from "@/components/admin/AdminField";
import { QuestionBankShell } from "@/components/admin/QuestionBankShell";
import { QuestionImportPanel } from "@/components/admin/QuestionImportPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { requireAdminRoute } from "@/lib/admin-guard";
import { listQbModulesFn, listQbQuestionsFn, saveQbQuestionFn, setQbQuestionActiveFn } from "@/lib/qb.functions";
import type { QbQuestionRecord } from "@/lib/qb-types";

export const Route = createFileRoute("/admin/question-bank/modules/$id")({
  beforeLoad: () => requireAdminRoute("/admin/question-bank/modules"),
  head: () => ({ meta: [{ title: "Module questions | IQmath Technologies" }] }),
  component: ModuleDetailPage,
});

const emptyOptions = [
  { text: "", isCorrect: true },
  { text: "", isCorrect: false },
  { text: "", isCorrect: false },
  { text: "", isCorrect: false },
];

function ModuleDetailPage() {
  const { id } = Route.useParams();
  const [title, setTitle] = useState("Module");
  const [query, setQuery] = useState("");
  const [questions, setQuestions] = useState<QbQuestionRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [explanation, setExplanation] = useState("");
  const [options, setOptions] = useState(emptyOptions);

  const reload = () => {
    void listQbQuestionsFn({ data: { moduleId: id, query } })
      .then(setQuestions)
      .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not load questions."));
  };

  useEffect(() => {
    void listQbModulesFn().then((modules) => {
      const module = modules.find((entry) => entry.id === id);
      if (module) setTitle(module.name);
    });
  }, [id]);

  useEffect(() => {
    void listQbQuestionsFn({ data: { moduleId: id, query } })
      .then(setQuestions)
      .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not load questions."));
  }, [id, query]);

  return (
    <QuestionBankShell title={title}>
      <QuestionImportPanel moduleId={id} onImported={reload} />
      <form
        className="mt-4 grid gap-4 rounded-2xl border border-border bg-card p-5 lg:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void saveQbQuestionFn({
            data: { id: editingId ?? undefined, moduleId: id, text, explanation, active: true, options },
          })
            .then(() => {
              toast.success(editingId ? "Question updated." : "Question added.");
              setEditingId(null);
              setText("");
              setExplanation("");
              setOptions(emptyOptions);
              reload();
            })
            .catch((caught: unknown) => toast.error(caught instanceof Error ? caught.message : "Could not save the question."));
        }}
      >
        <h2 className="text-xl font-semibold text-navy">{editingId ? "Edit question" : "Add question"}</h2>
        <AdminField label="Question">
          <Textarea value={text} onChange={(event) => setText(event.target.value)} required />
        </AdminField>
        {options.map((option, index) => (
          <div key={index} className="space-y-1">
            <p className="text-sm font-medium text-navy">Option {index + 1}</p>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="correct-option"
                checked={option.isCorrect}
                aria-label={`Mark option ${index + 1} as correct`}
                onChange={() => setOptions(options.map((entry, entryIndex) => ({ ...entry, isCorrect: entryIndex === index })))}
              />
              <Input
                aria-label={`Option ${index + 1}`}
                value={option.text}
                onChange={(event) =>
                  setOptions(options.map((entry, entryIndex) => (entryIndex === index ? { ...entry, text: event.target.value } : entry)))
                }
              />
            </label>
          </div>
        ))}
        <AdminField label="Explanation">
          <Textarea value={explanation} onChange={(event) => setExplanation(event.target.value)} />
        </AdminField>
        <Button type="submit" className="lg:justify-self-start">{editingId ? "Save question" : "Add question"}</Button>
      </form>
      <AdminField label="Search questions" className="mt-4">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} />
      </AdminField>
      <ul className="mt-4 space-y-3">
        {questions.map((question) => (
          <li key={question.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
            <p className="font-semibold text-navy">{question.text}</p>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
              {question.options.map((option) => (
                <li key={option.id}>
                  {option.isCorrect ? "✓ " : ""}
                  {option.text}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-muted-foreground">{question.active ? "Active" : "Inactive"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingId(question.id);
                  setText(question.text);
                  setExplanation(question.explanation);
                  setOptions(
                    [0, 1, 2, 3].map((index) => ({
                      text: question.options[index]?.text ?? "",
                      isCorrect: question.options[index]?.isCorrect ?? index === 0,
                    })),
                  );
                }}
              >
                Edit
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void setQbQuestionActiveFn({ data: { id: question.id, active: !question.active } })
                    .then(reload)
                    .catch((caught: unknown) =>
                      toast.error(caught instanceof Error ? caught.message : "Could not update the question."),
                    );
                }}
              >
                {question.active ? "Deactivate" : "Activate"}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </QuestionBankShell>
  );
}
