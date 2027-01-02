import { CirclePlay } from "lucide-react";

import { textLink } from "@/components/common/DetailParts";
import { ItemSection } from "@/components/practice/ItemPage";
import type { CourseModule, CourseSession, CourseSubtopic, CourseTopic } from "@/lib/course-modules";

function SessionBlock({ session }: { session: CourseSession }) {
  return (
    <div className="rounded-md bg-secondary p-4">
      <p className="font-medium text-navy">{session.title}</p>
      {session.explanation ? <p className="mt-1">{session.explanation}</p> : null}
      {session.videoUrl ? (
        <p className="mt-2 flex items-center gap-2 text-sm">
          <CirclePlay className="size-4 shrink-0" aria-hidden="true" />
          Recorded session
        </p>
      ) : null}
      {session.quiz.length > 0 ? (
        <div className="mt-3">
          <p className="text-sm font-medium text-navy">Quiz</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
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
    <div>
      <h5 className="font-medium text-navy">{subtopic.title}</h5>
      {subtopic.explanation ? <p className="mt-1">{subtopic.explanation}</p> : null}
      {subtopic.sessions.length > 0 ? (
        <div className="mt-3 space-y-3">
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
    <div>
      <h4 className="font-semibold text-navy">{topic.title}</h4>
      {topic.explanation ? <p className="mt-1">{topic.explanation}</p> : null}
      {topic.links.length > 0 ? (
        <ul className="mt-1">
          {topic.links.map((entry) => (
            <li key={`${topic.id}-${entry.link}`}>
              <a href={entry.link} target="_blank" rel="noopener noreferrer" className={textLink}>
                {entry.title}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {topic.subtopics.length > 0 ? (
        <div className="mt-4 space-y-4">
          {topic.subtopics.map((subtopic) => (
            <SubtopicBlock key={subtopic.id} subtopic={subtopic} />
          ))}
        </div>
      ) : null}
      {topic.sessions.length > 0 ? (
        <div className="mt-4 space-y-3">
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
    <ItemSection title="Modules">
      {modules.length === 0 ? (
        <p>Course modules will appear here.</p>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {modules.map((module) => (
            <article key={module.id} className="py-6">
              <h3 className="text-lg font-semibold text-navy">{module.title}</h3>
              {module.summary ? <p className="mt-1">{module.summary}</p> : null}
              <div className="mt-4 space-y-6">
                {module.topics.map((topic) => (
                  <TopicBlock key={topic.id} topic={topic} />
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </ItemSection>
  );
}
