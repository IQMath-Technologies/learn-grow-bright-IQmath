import { useState } from "react";
import { toast } from "sonner";

import { LinesPlaceholder } from "@/components/common/Placeholders";
import { AdminField } from "@/components/admin/AdminField";
import { CourseModulesEditor } from "@/components/admin/CourseModulesEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCatalog } from "@/lib/catalog-context";
import type { CatalogItem } from "@/lib/catalog";
import { courseGuideFor, curriculumFromModules, normalizeGuideDraft, type CourseGuide } from "@/lib/course-guide";
import { lessonsForCourse, lessonsFromModules } from "@/lib/course-lessons";

export function CourseGuideEditor({ item }: { item: CatalogItem }) {
  const { content, contentOverrides, ready, saveContent } = useCatalog();
  const lessons = lessonsForCourse(item.slug, content.courses);
  const [guide, setGuide] = useState<CourseGuide | null>(null);

  if (!ready) {
    return <LinesPlaceholder />;
  }

  const current = guide ?? courseGuideFor(item.slug, item, lessons, content.courseGuides);
  const curriculum = curriculumFromModules(current.modules);

  const update = (next: (value: CourseGuide) => CourseGuide) => {
    setGuide((prev) => next(prev ?? current));
  };

  const save = () => {
    const next = normalizeGuideDraft(current);
    saveContent({
      ...contentOverrides,
      courseGuides: { ...contentOverrides.courseGuides, [item.slug]: next },
      courses: { ...contentOverrides.courses, [item.slug]: lessonsFromModules(next.modules) },
    });
    setGuide(next);
    toast.success("Course agenda, modules, notes and recorded sessions saved.");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5 lg:p-6">
      <div>
        <h2 className="text-xl font-semibold text-navy">Course structure</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Details come from the listing fields above. Save this section to update agenda, modules, recorded sessions,
          quizzes and reference notes on the public page and learner Modules tab.
        </p>
      </div>

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-navy">Agenda</h3>
        <p className="text-sm text-muted-foreground">
          The agenda is the course plan. Curriculum explanations stay in sync with the modules below.
        </p>
        {current.agenda.map((entry, index) => (
          <div key={entry.id} className="space-y-2 rounded-xl border border-border p-4">
            <AdminField label="Agenda title">
              <Input
                value={entry.title}
                onChange={(event) =>
                  update((value) => ({
                    ...value,
                    agenda: value.agenda.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, title: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <AdminField label="When">
              <Input
                value={entry.when}
                onChange={(event) =>
                  update((value) => ({
                    ...value,
                    agenda: value.agenda.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, when: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <AdminField label="Agenda explanation">
              <Textarea
                value={entry.detail}
                onChange={(event) =>
                  update((value) => ({
                    ...value,
                    agenda: value.agenda.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, detail: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                update((value) => ({
                  ...value,
                  agenda: value.agenda.filter((_, rowIndex) => rowIndex !== index),
                }))
              }
            >
              Remove agenda item
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            update((value) => ({
              ...value,
              agenda: [...value.agenda, { id: crypto.randomUUID(), title: "New agenda item", when: "", detail: "" }],
            }))
          }
        >
          Add agenda item
        </Button>
        <div className="rounded-xl border border-border p-4">
          <h4 className="font-semibold text-navy">Curriculum</h4>
          <p className="mt-1 text-sm text-muted-foreground">
            These curriculum explanations update from the modules, topics and subtopics below.
          </p>
          {curriculum.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Add a module to build the curriculum.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {curriculum.map((module) => (
                <li key={module.id}>
                  <p className="text-sm font-medium text-navy">{module.title}</p>
                  {module.summary ? <p className="text-sm text-muted-foreground">{module.summary}</p> : null}
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {module.topics.map((topic) => (
                      <li key={topic.id}>{topic.title}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <CourseModulesEditor
        modules={current.modules}
        onChange={(modules) => update((value) => ({ ...value, modules }))}
      />

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-navy">Reference notes</h3>
        {current.notes.map((note, index) => (
          <div key={note.id} className="space-y-2 rounded-xl border border-border p-4">
            <AdminField label="Note title">
              <Input
                value={note.title}
                onChange={(event) =>
                  update((value) => ({
                    ...value,
                    notes: value.notes.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, title: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <AdminField label="Reference explanation">
              <Textarea
                value={note.body}
                onChange={(event) =>
                  update((value) => ({
                    ...value,
                    notes: value.notes.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, body: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <AdminField label="Reference link">
              <Input
                value={note.link}
                onChange={(event) =>
                  update((value) => ({
                    ...value,
                    notes: value.notes.map((row, rowIndex) =>
                      rowIndex === index ? { ...row, link: event.target.value } : row,
                    ),
                  }))
                }
              />
            </AdminField>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                update((value) => ({
                  ...value,
                  notes: value.notes.filter((_, rowIndex) => rowIndex !== index),
                }))
              }
            >
              Remove note
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            update((value) => ({
              ...value,
              notes: [...value.notes, { id: crypto.randomUUID(), title: "New note", body: "", link: "" }],
            }))
          }
        >
          Add note
        </Button>
      </section>

      <Button type="button" onClick={save}>
        Save course structure
      </Button>
    </div>
  );
}
