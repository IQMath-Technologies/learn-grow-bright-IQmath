import { AdminField } from "@/components/admin/AdminField";
import { CourseTopicEditor } from "@/components/admin/CourseTopicEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CourseModule, CourseTopic } from "@/lib/course-modules";

function blankTopic(): CourseTopic {
  return {
    id: crypto.randomUUID(),
    title: "New topic",
    explanation: "",
    links: [],
    subtopics: [],
    sessions: [],
  };
}

export function CourseModulesEditor({
  modules,
  onChange,
}: {
  modules: CourseModule[];
  onChange: (modules: CourseModule[]) => void;
}) {
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold text-navy">Modules</h3>
      <p className="text-sm text-muted-foreground">
        Each module holds topics and subtopics with explanations, recorded sessions, and quizzes. Saving this structure
        also updates the Modules tab learners use to watch recorded sessions.
      </p>
      {modules.map((module, moduleIndex) => (
        <div key={module.id} className="space-y-2 rounded-xl border border-border p-4">
          <AdminField label="Module title">
            <Input
              value={module.title}
              onChange={(event) =>
                onChange(
                  modules.map((entry, index) =>
                    index === moduleIndex ? { ...entry, title: event.target.value } : entry,
                  ),
                )
              }
            />
          </AdminField>
          <AdminField label="Module summary">
            <Textarea
              value={module.summary}
              onChange={(event) =>
                onChange(
                  modules.map((entry, index) =>
                    index === moduleIndex ? { ...entry, summary: event.target.value } : entry,
                  ),
                )
              }
            />
          </AdminField>
          {module.topics.map((topic, topicIndex) => (
            <CourseTopicEditor
              key={topic.id}
              topic={topic}
              onChange={(next) =>
                onChange(
                  modules.map((entry, index) =>
                    index === moduleIndex
                      ? { ...entry, topics: entry.topics.map((row, rowIndex) => (rowIndex === topicIndex ? next : row)) }
                      : entry,
                  ),
                )
              }
              onRemove={() =>
                onChange(
                  modules.map((entry, index) =>
                    index === moduleIndex
                      ? { ...entry, topics: entry.topics.filter((_, rowIndex) => rowIndex !== topicIndex) }
                      : entry,
                  ),
                )
              }
            />
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onChange(
                  modules.map((entry, index) =>
                    index === moduleIndex ? { ...entry, topics: [...entry.topics, blankTopic()] } : entry,
                  ),
                )
              }
            >
              Add topic
            </Button>
            <Button type="button" variant="outline" onClick={() => onChange(modules.filter((_, index) => index !== moduleIndex))}>
              Remove module
            </Button>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          onChange([
            ...modules,
            { id: crypto.randomUUID(), title: "New module", summary: "", topics: [], sections: [] },
          ])
        }
      >
        Add module
      </Button>
    </section>
  );
}
