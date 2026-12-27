import type { LessonExplain } from "@/lib/course-lesson-context";
import type { CourseLesson } from "@/lib/content-store";

function ExplainBlock({ title, body }: { title: string; body: string }) {
  if (!title && !body) return null;
  return (
    <section className="rounded-2xl border border-border p-4">
      {title ? <h3 className="font-semibold text-navy">{title}</h3> : null}
      {body ? <p className="mt-1 text-sm text-muted-foreground">{body}</p> : null}
    </section>
  );
}

export function CourseLessonCopy({ lesson, explain }: { lesson: CourseLesson; explain: LessonExplain | null }) {
  return (
    <div className="mt-4 space-y-3">
      <div>
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">{lesson.type.replace("_", " ")}</p>
        <h2 className="mt-1 font-display text-2xl font-bold text-navy">{lesson.title}</h2>
      </div>
      {explain ? (
        <div className="space-y-3">
          <ExplainBlock title={explain.module.title} body={explain.module.body} />
          {explain.topic ? <ExplainBlock title={explain.topic.title} body={explain.topic.body} /> : null}
          {explain.subtopics.map((subtopic) => (
            <ExplainBlock key={subtopic.title} title={subtopic.title} body={subtopic.body} />
          ))}
          {explain.session ? (
            <ExplainBlock title={`${explain.session.title} explanation`} body={explain.session.body} />
          ) : null}
        </div>
      ) : (
        <p className="text-muted-foreground">{lesson.notes}</p>
      )}
      {lesson.instructions ? <p className="text-sm text-muted-foreground">{lesson.instructions}</p> : null}
      {lesson.resourceLinks.length > 0 ? (
        <section className="rounded-2xl border border-border p-4">
          <h3 className="font-semibold text-navy">Resources</h3>
          <ul className="mt-2 space-y-2">
            {lesson.resourceLinks.map((resource) => (
              <li key={`${resource.title}-${resource.link}`}>
                <a
                  href={resource.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-primary"
                >
                  {resource.title}
                </a>
                <p className="text-xs text-muted-foreground">{resource.link}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
