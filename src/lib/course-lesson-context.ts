import type { CourseModule, CourseSession, CourseSubtopic, CourseTopic } from "@/lib/course-modules";

export interface LessonExplainBlock {
  title: string;
  body: string;
}

export interface LessonExplain {
  module: LessonExplainBlock;
  topic: LessonExplainBlock | null;
  subtopics: LessonExplainBlock[];
  session: LessonExplainBlock | null;
}

function sessionIdFromLesson(lessonId: string) {
  return lessonId.endsWith("-quiz") ? lessonId.slice(0, -"-quiz".length) : lessonId;
}

function topicSubtopics(topic: CourseTopic, active: CourseSubtopic | null): LessonExplainBlock[] {
  const source = active ? [active] : topic.subtopics;
  return source
    .map((subtopic) => ({ title: subtopic.title, body: subtopic.explanation }))
    .filter((entry) => entry.title || entry.body);
}

function explainFromMatch(
  module: CourseModule,
  topic: CourseTopic,
  subtopic: CourseSubtopic | null,
  session: CourseSession,
): LessonExplain {
  return {
    module: { title: module.title, body: module.summary },
    topic: { title: topic.title, body: topic.explanation },
    subtopics: topicSubtopics(topic, subtopic),
    session: { title: session.title, body: session.explanation },
  };
}

export function lessonExplain(modules: CourseModule[], lessonId: string): LessonExplain | null {
  const sessionId = sessionIdFromLesson(lessonId);
  for (const module of modules) {
    for (const topic of module.topics) {
      const topicSession = topic.sessions.find((session) => session.id === sessionId);
      if (topicSession) return explainFromMatch(module, topic, null, topicSession);
      for (const subtopic of topic.subtopics) {
        const session = subtopic.sessions.find((entry) => entry.id === sessionId);
        if (session) return explainFromMatch(module, topic, subtopic, session);
      }
    }
  }
  return null;
}

export function courseModulesHref(courseSlug: string, surface: "public" | "app") {
  const path = `/learn/courses/${courseSlug}`;
  const base = surface === "app" ? `/dashboard/catalog${path}` : path;
  return `${base}?tab=Modules`;
}
