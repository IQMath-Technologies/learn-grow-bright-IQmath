import type { CourseModule, CourseSession, CourseSubtopic, CourseTopic } from "@/lib/course-modules";

function SessionBlock({ session }: { session: CourseSession }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-sm font-semibold text-navy">{session.title}</p>
      {session.explanation ? <p className="mt-1 text-sm text-muted-foreground">{session.explanation}</p> : null}
      {session.videoUrl ? (
        <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-primary">Recorded session</p>
      ) : null}
      {session.quiz.length > 0 ? (
        <div className="mt-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Quiz</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {session.quiz.map((question) => (
              <li key={question.id}>{question.prompt}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function SubtopicBlock({ subtopic }: { subtopic: CourseSubtopic }) {
  return (
    <div className="rounded-lg bg-secondary/40 p-3">
      <h5 className="text-sm font-semibold text-navy">{subtopic.title}</h5>
      {subtopic.explanation ? <p className="mt-1 text-sm text-muted-foreground">{subtopic.explanation}</p> : null}
      {subtopic.sessions.length > 0 ? (
        <div className="mt-2 space-y-2">
          {subtopic.sessions.map((session) => (
            <SessionBlock key={session.id} session={session} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function TopicBlock({ topic }: { topic: CourseTopic }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <h4 className="text-sm font-semibold text-navy">{topic.title}</h4>
      {topic.explanation ? <p className="mt-1 text-sm text-muted-foreground">{topic.explanation}</p> : null}
      {topic.links.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {topic.links.map((entry) => (
            <li key={`${topic.id}-${entry.link}`}>
              <a
                href={entry.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-sm font-medium text-primary"
              >
                {entry.title}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {topic.subtopics.length > 0 ? (
        <div className="mt-3 space-y-2">
          {topic.subtopics.map((subtopic) => (
            <SubtopicBlock key={subtopic.id} subtopic={subtopic} />
          ))}
        </div>
      ) : null}
      {topic.sessions.length > 0 ? (
        <div className="mt-3 space-y-2">
          {topic.sessions.map((session) => (
            <SessionBlock key={session.id} session={session} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function CourseModulesPanel({ modules }: { modules: CourseModule[] }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <h2 className="text-lg font-bold text-navy">Modules</h2>
      {modules.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Course modules will appear here.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {modules.map((module) => (
            <article key={module.id} className="rounded-xl border border-border p-3">
              <h3 className="font-semibold text-navy">{module.title}</h3>
              {module.summary ? <p className="mt-1 text-sm text-muted-foreground">{module.summary}</p> : null}
              <div className="mt-3 space-y-3">
                {module.topics.map((topic) => (
                  <TopicBlock key={topic.id} topic={topic} />
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
