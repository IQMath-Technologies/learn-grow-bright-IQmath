import { StepList, textLink } from "@/components/common/DetailParts";
import { CourseModulesPanel } from "@/components/learn/CourseModulesPanel";
import { ItemSection } from "@/components/practice/ItemPage";
import type { CourseGuide } from "@/lib/course-guide";

export function CourseGuidePanel({
  tab,
  guide,
}: {
  tab: "Agenda" | "Modules" | "Reference notes";
  guide: CourseGuide;
}) {
  if (tab === "Modules") {
    return <CourseModulesPanel modules={guide.modules} />;
  }
  if (tab === "Agenda") {
    return (
      <>
        <ItemSection title="Course agenda">
          {guide.agenda.length === 0 ? (
            <p>The agenda for this course will appear here.</p>
          ) : (
            <StepList
              steps={guide.agenda.map((entry, index) => ({ ...entry, when: entry.when || `Part ${index + 1}` }))}
            />
          )}
        </ItemSection>
        <ItemSection title="Curriculum">
          {guide.curriculum.length === 0 ? (
            <p>The curriculum for this course will appear here.</p>
          ) : (
            <div className="divide-y divide-border border-y border-border">
              {guide.curriculum.map((module) => (
                <article key={module.id} className="py-5">
                  <h3 className="text-lg font-semibold text-navy">{module.title}</h3>
                  {module.summary ? <p className="mt-1">{module.summary}</p> : null}
                  <ul className="mt-4 space-y-4">
                    {module.topics.map((topic) => (
                      <li key={topic.id}>
                        <p className="font-medium text-navy">{topic.title}</p>
                        {topic.points.length > 0 ? (
                          <ul className="mt-1 list-disc space-y-1 pl-5">
                            {topic.points.map((point) => (
                              <li key={point}>{point}</li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </ItemSection>
      </>
    );
  }

  return (
    <ItemSection title="Reference notes">
      {guide.notes.length === 0 ? (
        <p>Reference notes for this course will appear here.</p>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {guide.notes.map((note) => (
            <article key={note.id} className="py-4">
              <h3 className="font-semibold text-navy">{note.title}</h3>
              <p className="mt-1">{note.body}</p>
              {note.link ? (
                <a href={note.link} target="_blank" rel="noopener noreferrer" className={textLink}>
                  Open reference
                </a>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </ItemSection>
  );
}
