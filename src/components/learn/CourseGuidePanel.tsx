import { CourseModulesPanel } from "@/components/learn/CourseModulesPanel";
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
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-lg font-bold text-navy">Course agenda</h2>
        {guide.agenda.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">The agenda for this course will appear here.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {guide.agenda.map((entry, index) => (
              <li key={entry.id} className="rounded-xl border border-border p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  {entry.when || `Part ${index + 1}`}
                </p>
                <h3 className="mt-1 font-semibold text-navy">{entry.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{entry.detail}</p>
              </li>
            ))}
          </ol>
        )}
        <h2 className="mt-6 text-lg font-bold text-navy">Curriculum</h2>
        {guide.curriculum.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">The curriculum for this course will appear here.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {guide.curriculum.map((module) => (
              <article key={module.id} className="rounded-xl border border-border p-3">
                <h3 className="font-semibold text-navy">{module.title}</h3>
                {module.summary ? <p className="mt-1 text-sm text-muted-foreground">{module.summary}</p> : null}
                <ul className="mt-2 space-y-2">
                  {module.topics.map((topic) => (
                    <li key={topic.id}>
                      <p className="text-sm font-medium text-navy">{topic.title}</p>
                      {topic.points.length > 0 ? (
                        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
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
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="text-lg font-bold text-navy">Reference notes</h2>
      {guide.notes.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Reference notes for this course will appear here.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {guide.notes.map((note) => (
            <article key={note.id} className="rounded-xl border border-border p-3">
              <h3 className="font-semibold text-navy">{note.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{note.body}</p>
              {note.link ? (
                <a
                  href={note.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary"
                >
                  Open reference
                </a>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
