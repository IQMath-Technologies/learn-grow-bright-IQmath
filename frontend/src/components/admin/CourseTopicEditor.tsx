import { AdminField } from "@/components/admin/AdminField";
import { CourseSessionEditor } from "@/components/admin/CourseSessionEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { linksFromText, linksToText, type CourseSession, type CourseSubtopic, type CourseTopic } from "@/lib/course-modules";

function blankSession(): CourseSession {
  return { id: crypto.randomUUID(), title: "New recorded session", explanation: "", videoUrl: "", quiz: [] };
}

function blankSubtopic(): CourseSubtopic {
  return { id: crypto.randomUUID(), title: "New subtopic", explanation: "", sessions: [] };
}

export function CourseTopicEditor({
  topic,
  onChange,
  onRemove,
}: {
  topic: CourseTopic;
  onChange: (topic: CourseTopic) => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-border p-4">
      <AdminField label="Topic title">
        <Input value={topic.title} onChange={(event) => onChange({ ...topic, title: event.target.value })} />
      </AdminField>
      <AdminField label="Topic explanation">
        <Textarea value={topic.explanation} onChange={(event) => onChange({ ...topic, explanation: event.target.value })} />
      </AdminField>
      <AdminField label="Topic links">
        <Textarea
          value={linksToText(topic.links)}
          onChange={(event) => onChange({ ...topic, links: linksFromText(event.target.value) })}
          placeholder="One per line: title | https://..."
        />
      </AdminField>
      {topic.subtopics.map((subtopic, subtopicIndex) => (
        <div key={subtopic.id} className="space-y-2 rounded-xl border border-border p-4">
          <AdminField label="Subtopic title">
            <Input
              value={subtopic.title}
              onChange={(event) =>
                onChange({
                  ...topic,
                  subtopics: topic.subtopics.map((entry, index) =>
                    index === subtopicIndex ? { ...entry, title: event.target.value } : entry,
                  ),
                })
              }
            />
          </AdminField>
          <AdminField label="Subtopic explanation">
            <Textarea
              value={subtopic.explanation}
              onChange={(event) =>
                onChange({
                  ...topic,
                  subtopics: topic.subtopics.map((entry, index) =>
                    index === subtopicIndex ? { ...entry, explanation: event.target.value } : entry,
                  ),
                })
              }
            />
          </AdminField>
          {subtopic.sessions.map((session, sessionIndex) => (
            <CourseSessionEditor
              key={session.id}
              session={session}
              onChange={(next) =>
                onChange({
                  ...topic,
                  subtopics: topic.subtopics.map((entry, index) =>
                    index === subtopicIndex
                      ? {
                          ...entry,
                          sessions: entry.sessions.map((row, rowIndex) => (rowIndex === sessionIndex ? next : row)),
                        }
                      : entry,
                  ),
                })
              }
              onRemove={() =>
                onChange({
                  ...topic,
                  subtopics: topic.subtopics.map((entry, index) =>
                    index === subtopicIndex
                      ? { ...entry, sessions: entry.sessions.filter((_, rowIndex) => rowIndex !== sessionIndex) }
                      : entry,
                  ),
                })
              }
            />
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onChange({
                  ...topic,
                  subtopics: topic.subtopics.map((entry, index) =>
                    index === subtopicIndex ? { ...entry, sessions: [...entry.sessions, blankSession()] } : entry,
                  ),
                })
              }
            >
              Add recorded session
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onChange({
                  ...topic,
                  subtopics: topic.subtopics.filter((_, index) => index !== subtopicIndex),
                })
              }
            >
              Remove subtopic
            </Button>
          </div>
        </div>
      ))}
      {topic.sessions.map((session, sessionIndex) => (
        <CourseSessionEditor
          key={session.id}
          session={session}
          onChange={(next) =>
            onChange({
              ...topic,
              sessions: topic.sessions.map((entry, index) => (index === sessionIndex ? next : entry)),
            })
          }
          onRemove={() =>
            onChange({
              ...topic,
              sessions: topic.sessions.filter((_, index) => index !== sessionIndex),
            })
          }
        />
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange({ ...topic, subtopics: [...topic.subtopics, blankSubtopic()] })}
        >
          Add subtopic
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange({ ...topic, sessions: [...topic.sessions, blankSession()] })}
        >
          Add recorded session
        </Button>
        <Button type="button" variant="outline" onClick={onRemove}>
          Remove topic
        </Button>
      </div>
    </div>
  );
}
