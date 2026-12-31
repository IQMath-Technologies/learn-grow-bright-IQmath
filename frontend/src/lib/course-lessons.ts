import { emptyLesson, type CourseLesson } from "@/lib/content-store";
import { courseGuideFor, type CourseGuide } from "@/lib/course-guide";
import type { CourseModule, CourseSession } from "@/lib/course-modules";
import type { CatalogItem } from "@/lib/catalog";

function videoLesson(
  id: string,
  module: string,
  title: string,
  url: string,
  notes: string,
  resourceLinks: CourseLesson["resourceLinks"] = [],
): CourseLesson {
  return emptyLesson({ id, title, notes, type: "video", url, module, resourceLinks });
}

const seedCourseLessons: Record<string, CourseLesson[]> = {
  "algebra-foundations": [
    videoLesson(
      "alg-1",
      "Introduction to algebra",
      "Why algebra uses letters",
      "https://www.youtube.com/watch?v=Tm98lnrlbMA",
      "See why unknown values are written with symbols before solving equations.",
      [{ title: "Khan Academy algebra overview", link: "https://www.khanacademy.org/math/algebra" }],
    ),
    videoLesson(
      "alg-2",
      "Introduction to algebra",
      "What is a variable?",
      "https://www.youtube.com/watch?v=tHYis-DP0oU",
      "A variable is a symbol that can stand for different values.",
    ),
    videoLesson(
      "alg-3",
      "Expressions",
      "Combining like terms",
      "https://www.youtube.com/watch?v=CLWpkv6ccpA",
      "Add only the terms that share the same variable part.",
    ),
    videoLesson(
      "alg-4",
      "Graphs",
      "Introduction to the coordinate plane",
      "https://www.youtube.com/watch?v=N4nrdf0yYfM",
      "Plot points and read a graph before later equation work.",
    ),
  ],
};

export function lessonsForCourse(slug: string, overrides: Record<string, CourseLesson[]>) {
  const saved = overrides[slug];
  if (saved) return saved;
  return seedCourseLessons[slug] ?? [];
}

function lessonsFromSession(
  session: CourseSession,
  moduleTitle: string,
  resourceLinks: CourseLesson["resourceLinks"],
): CourseLesson[] {
  const lessons: CourseLesson[] = [
    emptyLesson({
      id: session.id,
      title: session.title,
      notes: session.explanation,
      type: session.videoUrl ? "video" : "note",
      url: session.videoUrl,
      module: moduleTitle,
      resourceLinks,
    }),
  ];
  if (session.quiz.length > 0) {
    lessons.push(
      emptyLesson({
        id: `${session.id}-quiz`,
        title: `${session.title} quiz`,
        notes: `Check your understanding of ${session.title}.`,
        type: "quiz",
        module: moduleTitle,
        quizQuestions: session.quiz,
      }),
    );
  }
  return lessons;
}

export function lessonsFromModules(modules: CourseModule[]): CourseLesson[] {
  return modules.flatMap((module) =>
    module.topics.flatMap((topic) => [
      ...topic.sessions.flatMap((session) => lessonsFromSession(session, module.title, topic.links)),
      ...topic.subtopics.flatMap((subtopic) =>
        subtopic.sessions.flatMap((session) => lessonsFromSession(session, module.title, topic.links)),
      ),
    ]),
  );
}

export function syncedLessonsForCourse(
  slug: string,
  item: CatalogItem,
  courses: Record<string, CourseLesson[]>,
  courseGuides: Record<string, CourseGuide>,
) {
  const savedLessons = lessonsForCourse(slug, courses);
  const guide = courseGuideFor(slug, item, savedLessons, courseGuides);
  const fromModules = lessonsFromModules(guide.modules);
  return fromModules.length > 0 ? fromModules : savedLessons;
}
