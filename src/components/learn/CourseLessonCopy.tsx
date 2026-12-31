import { textLink } from "@/components/common/DetailParts";
import type { LessonExplain } from "@/lib/course-lesson-context";
import type { CourseLesson } from "@/lib/content-store";

function ExplainBlock({ title, body }: { title: string; body: string }) {
  if (!title && !body) return null;
  return (
    <section>
      {title ? <h3 className="text-lg font-semibold text-navy">{title}</h3> : null}
      {body ? <p className="mt-1 text-pretty text-muted-foreground">{body}</p> : null}
    </section>
  );
}

export function CourseLessonCopy({ lesson, explain }: { lesson: CourseLesson; explain: LessonExplain | null }) {
  return (
    <div className="mt-6 max-w-[40rem] space-y-6">
      <div>
        <p className="text-sm text-muted-foreground first-letter:uppercase">{lesson.type.replace("_", " ")}</p>
        <h2 className="mt-1 text-2xl font-semibold text-balance text-navy">{lesson.title}</h2>
      </div>
      {explain ? (
        <>
          <ExplainBlock title={explain.module.title} body={explain.module.body} />
          {explain.topic ? <ExplainBlock title={explain.topic.title} body={explain.topic.body} /> : null}
          {explain.subtopics.map((subtopic) => (
            <ExplainBlock key={subtopic.title} title={subtopic.title} body={subtopic.body} />
          ))}
          {explain.session ? (
            <ExplainBlock title={`${explain.session.title} explanation`} body={explain.session.body} />
          ) : null}
        </>
      ) : (
        <p className="text-pretty text-muted-foreground">{lesson.notes}</p>
      )}
      {lesson.instructions ? <p className="text-pretty text-muted-foreground">{lesson.instructions}</p> : null}
      {lesson.resourceLinks.length > 0 ? (
        <section>
          <h3 className="text-lg font-semibold text-navy">Resources</h3>
          <ul className="mt-1 divide-y divide-border">
            {lesson.resourceLinks.map((resource) => (
              <li key={`${resource.title}-${resource.link}`} className="py-2">
                <a href={resource.link} target="_blank" rel="noopener noreferrer" className={textLink}>
                  {resource.title}
                </a>
                <p className="text-sm wrap-anywhere text-muted-foreground">{resource.link}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
