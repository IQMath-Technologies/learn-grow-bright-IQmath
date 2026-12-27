import type { CatalogItem } from "@/lib/catalog";
import { slugify } from "@/lib/catalog-store";
import type { CourseLesson, CourseQuizQuestion, ResourceLink } from "@/lib/content-store";
import { isCourseQuizQuestion } from "@/lib/content-store";

export type { CourseQuizQuestion };

export interface CourseSession {
  id: string;
  title: string;
  explanation: string;
  videoUrl: string;
  quiz: CourseQuizQuestion[];
}

export interface CourseSubtopic {
  id: string;
  title: string;
  explanation: string;
  sessions: CourseSession[];
}

export interface CourseTopic {
  id: string;
  title: string;
  explanation: string;
  links: ResourceLink[];
  subtopics: CourseSubtopic[];
  sessions: CourseSession[];
}

export interface CourseModuleSection {
  id: string;
  title: string;
  information: string;
  links: ResourceLink[];
}

export interface CourseModule {
  id: string;
  title: string;
  summary: string;
  topics: CourseTopic[];
  sections: CourseModuleSection[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isResourceLink(value: unknown): value is ResourceLink {
  return isRecord(value) && typeof value["title"] === "string" && typeof value["link"] === "string";
}

export function isCourseSession(value: unknown): value is CourseSession {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["explanation"] === "string" &&
    typeof value["videoUrl"] === "string" &&
    Array.isArray(value["quiz"]) &&
    value["quiz"].every(isCourseQuizQuestion)
  );
}

export function isCourseSubtopic(value: unknown): value is CourseSubtopic {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["explanation"] === "string" &&
    Array.isArray(value["sessions"]) &&
    value["sessions"].every(isCourseSession)
  );
}

export function isCourseTopic(value: unknown): value is CourseTopic {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["explanation"] === "string" &&
    Array.isArray(value["links"]) &&
    value["links"].every(isResourceLink) &&
    Array.isArray(value["subtopics"]) &&
    value["subtopics"].every(isCourseSubtopic) &&
    Array.isArray(value["sessions"]) &&
    value["sessions"].every(isCourseSession)
  );
}

export function isCourseModuleSection(value: unknown): value is CourseModuleSection {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["information"] === "string" &&
    Array.isArray(value["links"]) &&
    value["links"].every(isResourceLink)
  );
}

export function isCourseModule(value: unknown): value is CourseModule {
  if (!isRecord(value) || typeof value["id"] !== "string" || typeof value["title"] !== "string") return false;
  if (typeof value["summary"] !== "string") return false;
  const topics = value["topics"];
  const sections = value["sections"];
  const topicsOk = topics === undefined || (Array.isArray(topics) && topics.every(isCourseTopic));
  const sectionsOk = sections === undefined || (Array.isArray(sections) && sections.every(isCourseModuleSection));
  return topicsOk && sectionsOk && (Array.isArray(topics) || Array.isArray(sections));
}

function emptySession(partial: Partial<CourseSession> & Pick<CourseSession, "id" | "title">): CourseSession {
  return {
    id: partial.id,
    title: partial.title,
    explanation: partial.explanation ?? "",
    videoUrl: partial.videoUrl ?? "",
    quiz: partial.quiz ?? [],
  };
}

function sessionFromLesson(lesson: CourseLesson): CourseSession {
  return emptySession({
    id: lesson.id,
    title: lesson.title,
    explanation: lesson.notes,
    videoUrl: lesson.url,
    quiz: lesson.quizQuestions,
  });
}

function topicFromSection(section: CourseModuleSection, lesson: CourseLesson | undefined): CourseTopic {
  return {
    id: section.id,
    title: section.title,
    explanation: section.information,
    links: section.links,
    subtopics: [],
    sessions: lesson ? [sessionFromLesson(lesson)] : [],
  };
}

export function upgradeCourseModules(modules: CourseModule[], lessons: CourseLesson[]): CourseModule[] {
  return modules.map((module) => {
    const topics = Array.isArray(module.topics) ? module.topics : [];
    if (topics.length > 0) {
      return { ...module, topics, sections: module.sections ?? [] };
    }
    const sections = Array.isArray(module.sections) ? module.sections : [];
    return {
      ...module,
      sections,
      topics: sections.map((section) =>
        topicFromSection(
          section,
          lessons.find((lesson) => lesson.id === section.id || lesson.title === section.title),
        ),
      ),
    };
  });
}

export function modulesFromLessons(lessons: CourseLesson[]): CourseModule[] {
  const modules: CourseModule[] = [];
  for (const lesson of lessons) {
    let current = modules.find((entry) => entry.title === lesson.module);
    if (!current) {
      current = {
        id: slugify(lesson.module) || lesson.id,
        title: lesson.module,
        summary: "",
        topics: [],
        sections: [],
      };
      modules.push(current);
    }
    current.topics.push({
      id: lesson.id,
      title: lesson.title,
      explanation: [lesson.notes, lesson.instructions].map((entry) => entry.trim()).filter(Boolean).join(" "),
      links: lesson.resourceLinks,
      subtopics: [],
      sessions: [sessionFromLesson(lesson)],
    });
  }
  return modules;
}

export function generatedCourseModules(item: CatalogItem, lessons: CourseLesson[]): CourseModule[] {
  const fromLessons = modulesFromLessons(lessons);
  if (fromLessons.length > 0) return fromLessons;
  return [
    {
      id: `${item.slug}-module-1`,
      title: "Course module",
      summary: item.summary,
      sections: [],
      topics: item.whatYouGet.map((entry, index) => ({
        id: `${item.slug}-topic-${index + 1}`,
        title: entry,
        explanation: item.description,
        links: [],
        subtopics: [],
        sessions: [],
      })),
    },
  ];
}

function quiz(id: string, prompt: string, options: string[], answer: number): CourseQuizQuestion {
  return { id, prompt, options, answer };
}

export const seedCourseModules: Record<string, CourseModule[]> = {
  "algebra-foundations": [
    {
      id: "alg-mod-intro",
      title: "Introduction to algebra",
      summary: "Start with the language of algebra, then meet variables.",
      sections: [],
      topics: [
        {
          id: "alg-topic-letters",
          title: "Why algebra uses letters",
          explanation: "Unknown values are written with symbols so you can solve a problem before the number is known.",
          links: [{ title: "Khan Academy algebra overview", link: "https://www.khanacademy.org/math/algebra" }],
          subtopics: [
            {
              id: "alg-sub-symbols",
              title: "Symbols for unknown values",
              explanation: "A letter stands in for a number until you solve the problem.",
              sessions: [],
            },
          ],
          sessions: [
            {
              id: "alg-1",
              title: "Why algebra uses letters",
              explanation: "See why unknown values are written with symbols before solving equations.",
              videoUrl: "https://www.youtube.com/watch?v=Tm98lnrlbMA",
              quiz: [
                quiz(
                  "alg-1-q1",
                  "Why does algebra use letters?",
                  ["To decorate the page", "To stand for unknown numbers", "To replace every number", "To hide the answer"],
                  1,
                ),
              ],
            },
          ],
        },
        {
          id: "alg-topic-variable",
          title: "What is a variable?",
          explanation:
            "A variable is a letter that can stand for different values. Keep the same meaning for that letter inside one problem.",
          links: [],
          subtopics: [
            {
              id: "alg-sub-same-letter",
              title: "One letter, one meaning",
              explanation: "Inside one problem, the same letter keeps the same value.",
              sessions: [],
            },
          ],
          sessions: [
            {
              id: "alg-2",
              title: "What is a variable?",
              explanation: "A variable is a symbol that can stand for different values.",
              videoUrl: "https://www.youtube.com/watch?v=tHYis-DP0oU",
              quiz: [
                quiz(
                  "alg-2-q1",
                  "What is a variable?",
                  ["A fixed number", "A letter that can stand for different values", "A graph only", "A unit of length"],
                  1,
                ),
              ],
            },
          ],
        },
      ],
    },
    {
      id: "alg-mod-expressions",
      title: "Expressions",
      summary: "Rewrite expressions so later equation work stays clear.",
      sections: [],
      topics: [
        {
          id: "alg-topic-like-terms",
          title: "Combining like terms",
          explanation: "Add only the terms that share the same variable part. Constants combine with other constants.",
          links: [],
          subtopics: [
            {
              id: "alg-sub-constants",
              title: "Constants and like terms",
              explanation: "Constants combine with other constants. Variable terms combine only when the variable part matches.",
              sessions: [],
            },
          ],
          sessions: [
            {
              id: "alg-3",
              title: "Combining like terms",
              explanation: "Add only the terms that share the same variable part.",
              videoUrl: "https://www.youtube.com/watch?v=CLWpkv6ccpA",
              quiz: [
                quiz(
                  "alg-3-q1",
                  "Which terms can be combined?",
                  ["3x and 3y", "2x and 5x", "x and x²", "4 and 4x"],
                  1,
                ),
              ],
            },
          ],
        },
      ],
    },
    {
      id: "alg-mod-graphs",
      title: "Graphs",
      summary: "Use the coordinate plane to see algebra as a picture.",
      sections: [],
      topics: [
        {
          id: "alg-topic-plane",
          title: "Introduction to the coordinate plane",
          explanation: "A point is written as (x, y). Move along x first, then y, and label both axes before you plot.",
          links: [],
          subtopics: [
            {
              id: "alg-sub-axes",
              title: "Reading the axes",
              explanation: "The horizontal axis is x and the vertical axis is y.",
              sessions: [],
            },
          ],
          sessions: [
            {
              id: "alg-4",
              title: "Introduction to the coordinate plane",
              explanation: "Plot points and read a graph before later equation work.",
              videoUrl: "https://www.youtube.com/watch?v=N4nrdf0yYfM",
              quiz: [
                quiz(
                  "alg-4-q1",
                  "How is a point written?",
                  ["(y, x)", "(x, y)", "[x + y]", "x only"],
                  1,
                ),
              ],
            },
          ],
        },
      ],
    },
  ],
};

export function fallbackCourseModules(slug: string, item: CatalogItem, lessons: CourseLesson[]) {
  return seedCourseModules[slug] ?? generatedCourseModules(item, lessons);
}

function normalizeQuiz(questions: CourseQuizQuestion[]): CourseQuizQuestion[] {
  return questions
    .map((question) => {
      const options = question.options.map((option) => option.trim()).filter(Boolean);
      const answer = Number.isInteger(question.answer) ? question.answer : 0;
      return {
        ...question,
        prompt: question.prompt.trim(),
        options,
        answer: answer >= 0 && answer < options.length ? answer : 0,
      };
    })
    .filter((question) => question.prompt && question.options.length >= 2);
}

function normalizeSessions(sessions: CourseSession[]): CourseSession[] {
  return sessions
    .map((session) => ({
      ...session,
      title: session.title.trim(),
      explanation: session.explanation.trim(),
      videoUrl: session.videoUrl.trim(),
      quiz: normalizeQuiz(session.quiz),
    }))
    .filter((session) => session.title);
}

export function normalizeCourseModules(modules: CourseModule[]): CourseModule[] {
  return modules
    .map((module) => {
      const topics = (module.topics ?? []).map((topic) => ({
        ...topic,
        title: topic.title.trim(),
        explanation: topic.explanation.trim(),
        links: topic.links
          .map((entry) => ({ title: entry.title.trim(), link: entry.link.trim() }))
          .filter((entry) => entry.title && entry.link),
        sessions: normalizeSessions(topic.sessions ?? []),
        subtopics: (topic.subtopics ?? [])
          .map((subtopic) => ({
            ...subtopic,
            title: subtopic.title.trim(),
            explanation: subtopic.explanation.trim(),
            sessions: normalizeSessions(subtopic.sessions ?? []),
          }))
          .filter((subtopic) => subtopic.title),
      }));
      return {
        ...module,
        title: module.title.trim(),
        summary: module.summary.trim(),
        topics: topics.filter((topic) => topic.title),
        sections: [],
      };
    })
    .filter((module) => module.title);
}

export function linksFromText(value: string): ResourceLink[] {
  return value
    .split("\n")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      const [title, ...rest] = entry.split("|");
      const link = rest.join("|").trim();
      const name = title?.trim() ?? "";
      return name && link ? [{ title: name, link }] : [];
    });
}

export function linksToText(links: ResourceLink[]) {
  return links.map((entry) => `${entry.title} | ${entry.link}`).join("\n");
}
