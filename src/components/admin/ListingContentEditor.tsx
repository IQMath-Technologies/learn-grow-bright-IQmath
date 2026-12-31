import { useState } from "react";
import { toast } from "sonner";

import { LinesPlaceholder } from "@/components/common/Placeholders";
import { AdminField } from "@/components/admin/AdminField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CourseGuideEditor } from "@/components/admin/CourseGuideEditor";
import { EventGuideEditor } from "@/components/admin/EventGuideEditor";
import { LiveSessionEditor } from "@/components/admin/LiveSessionEditor";
import { useCatalog } from "@/lib/catalog-context";
import type { CatalogItem } from "@/lib/catalog";
import { isEventKind } from "@/lib/event-kinds";
import type { ChoiceQuestion } from "@/lib/questions";

function blankQuestion(topic: string, index: number): ChoiceQuestion {
  return {
    id: `${topic}-q${index}`,
    prompt: "",
    options: ["", "", "", ""],
    answer: 0,
    hint: "",
    solution: "",
    topic,
    difficulty: "Easy",
  };
}

function isDifficulty(value: string): value is ChoiceQuestion["difficulty"] {
  return value === "Easy" || value === "Medium" || value === "Hard";
}

export function ListingContentEditor({ item }: { item: CatalogItem }) {
  const { ready } = useCatalog();
  if (!ready) {
    return <LinesPlaceholder />;
  }
  if (item.kind === "course") {
    return (
      <CourseGuideEditor item={item} />
    );
  }
  if (item.kind === "live-course") {
    return <LiveSessionEditor item={item} />;
  }
  if (isEventKind(item.kind)) {
    return <EventGuideEditor item={item} />;
  }
  if (item.kind === "skill-topic" || item.kind === "hiring-track") {
    return <QuestionBankEditor slug={item.slug} topic={item.slug} kind="skills" />;
  }
  if (item.kind === "mock-test") {
    return <QuestionBankEditor slug={item.slug} topic={item.slug} kind="tests" />;
  }
  if (item.kind === "coding") return <CodingEditor slug={item.slug} />;
  if (item.kind === "article") return <ArticleEditor slug={item.slug} />;
  return (
    <p className="rounded-2xl border border-border bg-card p-5 lg:p-6 text-sm text-muted-foreground">
      This section uses the listing details above. Course lessons, practice questions, coding problems and article
      bodies appear here when the listing kind needs them.
    </p>
  );
}

function QuestionBankEditor({
  slug,
  topic,
  kind,
}: {
  slug: string;
  topic: string;
  kind: "skills" | "tests";
}) {
  const { content, contentOverrides, saveContent } = useCatalog();
  const initialQuestions = kind === "skills" ? (content.skills[slug] ?? []) : (content.tests[slug]?.questions ?? []);
  const [minutes, setMinutes] = useState(String(content.tests[slug]?.minutes ?? 10));
  const [questions, setQuestions] = useState<ChoiceQuestion[]>(
    initialQuestions.length > 0 ? initialQuestions : [blankQuestion(topic, 1)],
  );

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-5 lg:p-6">
      <h2 className="text-xl font-semibold text-navy">{kind === "tests" ? "Mock test content" : "Question bank"}</h2>
      {kind === "tests" ? (
        <AdminField label="Minutes">
          <Input value={minutes} onChange={(event) => setMinutes(event.target.value)} />
        </AdminField>
      ) : null}
      {questions.map((question, index) => (
        <div key={question.id} className="space-y-2 rounded-xl border border-border p-4">
          <AdminField label="Question">
            <Textarea
              value={question.prompt}
              onChange={(event) =>
                setQuestions((current) =>
                  current.map((entry, entryIndex) =>
                    entryIndex === index ? { ...entry, prompt: event.target.value } : entry,
                  ),
                )
              }
            />
          </AdminField>
          {question.options.map((option, optionIndex) => (
            <AdminField key={`${question.id}-${optionIndex}`} label={`Option ${optionIndex + 1}`}>
              <Input
                value={option}
                onChange={(event) =>
                  setQuestions((current) =>
                    current.map((entry, entryIndex) =>
                      entryIndex === index
                        ? {
                            ...entry,
                            options: entry.options.map((value, valueIndex) =>
                              valueIndex === optionIndex ? event.target.value : value,
                            ),
                          }
                        : entry,
                    ),
                  )
                }
              />
            </AdminField>
          ))}
          <div className="grid gap-2 sm:grid-cols-2">
            <AdminField label="Correct option">
              <Input
                value={String(question.answer)}
                onChange={(event) =>
                  setQuestions((current) =>
                    current.map((entry, entryIndex) =>
                      entryIndex === index ? { ...entry, answer: Number(event.target.value) || 0 } : entry,
                    ),
                  )
                }
                placeholder="Index starting at 0"
              />
            </AdminField>
            <AdminField label="Difficulty">
              <select
                className="h-11 w-full rounded-md border border-input px-3 bg-card text-base lg:h-9 lg:text-sm"
                value={question.difficulty}
                onChange={(event) => {
                  if (!isDifficulty(event.target.value)) return;
                  const difficulty = event.target.value;
                  setQuestions((current) =>
                    current.map((entry, entryIndex) => (entryIndex === index ? { ...entry, difficulty } : entry)),
                  );
                }}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </AdminField>
          </div>
          <AdminField label="Hint">
            <Input
              value={question.hint}
              onChange={(event) =>
                setQuestions((current) =>
                  current.map((entry, entryIndex) =>
                    entryIndex === index ? { ...entry, hint: event.target.value } : entry,
                  ),
                )
              }
            />
          </AdminField>
          <AdminField label="Solution">
            <Textarea
              value={question.solution}
              onChange={(event) =>
                setQuestions((current) =>
                  current.map((entry, entryIndex) =>
                    entryIndex === index ? { ...entry, solution: event.target.value } : entry,
                  ),
                )
              }
            />
          </AdminField>
          <Button
            type="button"
            variant="outline"
            onClick={() => setQuestions((current) => current.filter((_, entryIndex) => entryIndex !== index))}
          >
            Remove question
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setQuestions((current) => [...current, blankQuestion(topic, current.length + 1)])}
        >
          Add question
        </Button>
        <Button
          type="button"
          onClick={() => {
            const cleaned = questions.filter((question) => question.prompt.trim());
            if (kind === "skills") {
              saveContent({ ...contentOverrides, skills: { ...contentOverrides.skills, [slug]: cleaned } });
            } else {
              saveContent({
                ...contentOverrides,
                tests: {
                  ...contentOverrides.tests,
                  [slug]: { minutes: Number(minutes) || 10, questions: cleaned },
                },
              });
            }
            toast.success("Practice content saved.");
          }}
        >
          Save content
        </Button>
      </div>
    </div>
  );
}

function CodingEditor({ slug }: { slug: string }) {
  const { content, contentOverrides, saveContent } = useCatalog();
  const current = content.coding[slug];
  const [prompt, setPrompt] = useState(current?.prompt ?? "");
  const [starter, setStarter] = useState(current?.starter ?? "function solve(input) {\n  return '';\n}\n");
  const [hint, setHint] = useState(current?.hint ?? "");
  const [solution, setSolution] = useState(current?.solution ?? "");
  const [sampleIn, setSampleIn] = useState(current?.samples[0]?.input ?? "");
  const [sampleOut, setSampleOut] = useState(current?.samples[0]?.output ?? "");

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-5 lg:p-6">
      <h2 className="text-xl font-semibold text-navy">Coding problem</h2>
      <AdminField label="Prompt">
        <Textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} />
      </AdminField>
      <AdminField label="Starter code">
        <Textarea value={starter} onChange={(event) => setStarter(event.target.value)} />
      </AdminField>
      <AdminField label="Hint">
        <Input value={hint} onChange={(event) => setHint(event.target.value)} />
      </AdminField>
      <AdminField label="Solution">
        <Textarea value={solution} onChange={(event) => setSolution(event.target.value)} />
      </AdminField>
      <AdminField label="Sample input">
        <Textarea value={sampleIn} onChange={(event) => setSampleIn(event.target.value)} />
      </AdminField>
      <AdminField label="Sample output">
        <Input value={sampleOut} onChange={(event) => setSampleOut(event.target.value)} />
      </AdminField>
      <Button
        type="button"
        onClick={() => {
          saveContent({
            ...contentOverrides,
            coding: {
              ...contentOverrides.coding,
              [slug]: {
                prompt,
                starter,
                hint,
                solution,
                samples: sampleIn || sampleOut ? [{ input: sampleIn, output: sampleOut }] : [],
              },
            },
          });
          toast.success("Coding problem saved.");
        }}
      >
        Save problem
      </Button>
    </div>
  );
}

function ArticleEditor({ slug }: { slug: string }) {
  const { content, contentOverrides, saveContent } = useCatalog();
  const current = content.articles[slug];
  const [free, setFree] = useState(current?.free ?? "");
  const [full, setFull] = useState(current?.full ?? "");

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-5 lg:p-6">
      <h2 className="text-xl font-semibold text-navy">Article body</h2>
      <AdminField label="Free preview">
        <Textarea value={free} onChange={(event) => setFree(event.target.value)} />
      </AdminField>
      <AdminField label="Full article">
        <Textarea value={full} onChange={(event) => setFull(event.target.value)} />
      </AdminField>
      <Button
        type="button"
        onClick={() => {
          saveContent({
            ...contentOverrides,
            articles: { ...contentOverrides.articles, [slug]: { free, full } },
          });
          toast.success("Article saved.");
        }}
      >
        Save article
      </Button>
    </div>
  );
}
