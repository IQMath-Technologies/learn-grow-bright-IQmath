import type { CatalogItem } from "@/lib/catalog";
import { slugify } from "@/lib/catalog-store";
import type { CourseLesson } from "@/lib/content-store";
import {
  fallbackCourseModules,
  isCourseModule,
  normalizeCourseModules,
  seedCourseModules,
  upgradeCourseModules,
  type CourseModule,
} from "@/lib/course-modules";

export interface CourseAgendaItem {
  id: string;
  title: string;
  when: string;
  detail: string;
}

export interface CurriculumTopic {
  id: string;
  title: string;
  points: string[];
}

export interface CurriculumModule {
  id: string;
  title: string;
  summary: string;
  topics: CurriculumTopic[];
}

export interface ReferenceNote {
  id: string;
  title: string;
  body: string;
  link: string;
}

export interface CourseDynamicPage {
  id: string;
  slug: string;
  title: string;
  body: string;
}

export interface CourseGuide {
  agenda: CourseAgendaItem[];
  curriculum: CurriculumModule[];
  modules: CourseModule[];
  notes: ReferenceNote[];
  pages: CourseDynamicPage[];
  structureVersion?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAgendaItem(value: unknown): value is CourseAgendaItem {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["when"] === "string" &&
    typeof value["detail"] === "string"
  );
}

function isCurriculumTopic(value: unknown): value is CurriculumTopic {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    Array.isArray(value["points"]) &&
    value["points"].every((entry) => typeof entry === "string")
  );
}

function isCurriculumModule(value: unknown): value is CurriculumModule {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["summary"] === "string" &&
    Array.isArray(value["topics"]) &&
    value["topics"].every(isCurriculumTopic)
  );
}

function isReferenceNote(value: unknown): value is ReferenceNote {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["body"] === "string" &&
    typeof value["link"] === "string"
  );
}

function isCoursePage(value: unknown): value is CourseDynamicPage {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["slug"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["body"] === "string"
  );
}

export function isCourseGuide(value: unknown): value is CourseGuide {
  const modules = isRecord(value) ? value["modules"] : undefined;
  return (
    isRecord(value) &&
    Array.isArray(value["agenda"]) &&
    value["agenda"].every(isAgendaItem) &&
    Array.isArray(value["curriculum"]) &&
    value["curriculum"].every(isCurriculumModule) &&
    (modules === undefined || (Array.isArray(modules) && modules.every(isCourseModule))) &&
    Array.isArray(value["notes"]) &&
    value["notes"].every(isReferenceNote) &&
    Array.isArray(value["pages"]) &&
    value["pages"].every(isCoursePage) &&
    (value["structureVersion"] === undefined || typeof value["structureVersion"] === "number")
  );
}

function readGuideModules(value: CourseGuide): CourseModule[] {
  return Array.isArray(value.modules) ? value.modules.map((module) => ({
    ...module,
    topics: Array.isArray(module.topics) ? module.topics : [],
    sections: Array.isArray(module.sections) ? module.sections : [],
  })) : [];
}

export function readCourseGuides(value: unknown): Record<string, CourseGuide> {
  if (!isRecord(value)) return {};
  const next: Record<string, CourseGuide> = {};
  for (const [slug, entry] of Object.entries(value)) {
    if (isCourseGuide(entry)) next[slug] = { ...entry, modules: readGuideModules(entry) };
  }
  return next;
}

export function emptyCourseGuide(): CourseGuide {
  return { agenda: [], curriculum: [], modules: [], notes: [], pages: [] };
}

export function uniquePageSlug(title: string, pages: CourseDynamicPage[], currentId?: string) {
  const base = slugify(title) || "page";
  const reserved = new Set(["learn", "pages"]);
  let candidate = reserved.has(base) ? `${base}-page` : base;
  let index = 2;
  while (pages.some((page) => page.slug === candidate && page.id !== currentId)) {
    candidate = `${base}-${index}`;
    index += 1;
  }
  return candidate;
}

function notesFromLessons(lessons: CourseLesson[]): ReferenceNote[] {
  return lessons.flatMap((lesson) => {
    const notes: ReferenceNote[] = [];
    if (lesson.notes.trim()) {
      notes.push({
        id: `${lesson.id}-notes`,
        title: lesson.title,
        body: lesson.notes.trim(),
        link: "",
      });
    }
    for (const resource of lesson.resourceLinks) {
      notes.push({
        id: `${lesson.id}-${slugify(resource.title) || resource.link}`,
        title: resource.title,
        body: `Reference for ${lesson.title}.`,
        link: resource.link,
      });
    }
    return notes;
  });
}

export function generatedCourseGuide(item: CatalogItem, lessons: CourseLesson[]): CourseGuide {
  const courseModules = fallbackCourseModules(item.slug, item, lessons);
  const modules = curriculumFromModules(courseModules);
  const agenda =
    modules.length > 0
      ? modules.map((module, index) => ({
          id: `${module.id}-agenda`,
          title: module.title,
          when: `Part ${index + 1}`,
          detail: module.summary || `Work through ${module.topics.map((topic) => topic.title).join(", ")}.`,
        }))
      : [
          {
            id: `${item.slug}-start`,
            title: "Start the course",
            when: item.duration,
            detail: item.summary,
          },
        ];

  return {
    agenda,
    curriculum:
      modules.length > 0
        ? modules
        : [
            {
              id: `${item.slug}-overview`,
              title: "Course overview",
              summary: item.description,
              topics: item.whatYouGet.map((entry, index) => ({
                id: `${item.slug}-outcome-${index + 1}`,
                title: entry,
                points: [],
              })),
            },
          ],
    modules: courseModules,
    notes:
      notesFromLessons(lessons).length > 0
        ? notesFromLessons(lessons)
        : [
            {
              id: `${item.slug}-summary`,
              title: "Course summary",
              body: item.description,
              link: "",
            },
          ],
    pages: [
      {
        id: `${item.slug}-how-it-works`,
        slug: "how-this-course-works",
        title: "How this course works",
        body: `${item.title} is a ${item.duration} ${item.level.toLowerCase()} course. Open the agenda, follow the curriculum, then use the reference notes while you study.`,
      },
      {
        id: `${item.slug}-after-you-finish`,
        slug: "after-you-finish",
        title: "After you finish",
        body: `When you complete ${item.title}, review the reference notes and claim the certificate from the Modules tab.`,
      },
    ],
    structureVersion: 2,
  };
}

export const seedCourseGuides: Record<string, CourseGuide> = {
  "algebra-foundations": {
    agenda: [
      {
        id: "alg-agenda-1",
        title: "Introduction to algebra",
        when: "Week 1",
        detail: "Learn why algebra uses letters, then meet variables and simple expressions.",
      },
      {
        id: "alg-agenda-2",
        title: "Expressions",
        when: "Week 2",
        detail: "Combine like terms and rewrite expressions before solving equations.",
      },
      {
        id: "alg-agenda-3",
        title: "Graphs",
        when: "Week 3",
        detail: "Plot points, read a coordinate plane, and connect graphs to algebra.",
      },
      {
        id: "alg-agenda-4",
        title: "Review and checkpoints",
        when: "Week 4",
        detail: "Revisit each module, finish the practice checkpoints, and claim the certificate.",
      },
    ],
    curriculum: [
      {
        id: "alg-mod-intro",
        title: "Introduction to algebra",
        summary: "Build the language of algebra before solving equations.",
        topics: [
          {
            id: "alg-1",
            title: "Why algebra uses letters",
            points: ["Unknown values are written with symbols.", "A letter can stand for a number you have not found yet."],
          },
          {
            id: "alg-2",
            title: "What is a variable?",
            points: ["A variable can take different values.", "The same letter keeps the same meaning inside one problem."],
          },
        ],
      },
      {
        id: "alg-mod-expressions",
        title: "Expressions",
        summary: "Rewrite expressions so later equation work stays clear.",
        topics: [
          {
            id: "alg-3",
            title: "Combining like terms",
            points: ["Add only terms that share the same variable part.", "Constants combine with other constants."],
          },
        ],
      },
      {
        id: "alg-mod-graphs",
        title: "Graphs",
        summary: "Use the coordinate plane to see algebra as a picture.",
        topics: [
          {
            id: "alg-4",
            title: "Introduction to the coordinate plane",
            points: ["A point is written as (x, y).", "The horizontal axis is x and the vertical axis is y."],
          },
        ],
      },
    ],
    modules: seedCourseModules["algebra-foundations"] ?? [],
    notes: [
      {
        id: "alg-note-variables",
        title: "Variables and expressions",
        body: "Write the unknown with a letter. Keep like terms together. Check a simplified expression by substituting a number for the letter.",
        link: "",
      },
      {
        id: "alg-note-graphs",
        title: "Reading a graph",
        body: "Start at the origin. Move along x first, then y. Label both axes before you plot or read a point.",
        link: "",
      },
      {
        id: "alg-note-khan",
        title: "Khan Academy algebra overview",
        body: "Use this as extra reading after the introduction lessons.",
        link: "https://www.khanacademy.org/math/algebra",
      },
    ],
    pages: [
      {
        id: "alg-page-how",
        slug: "how-this-course-works",
        title: "How this course works",
        body: "Start with the agenda for the four-week plan. Use the curriculum to see each module and topic. Keep the reference notes open while you watch the recorded lessons in Modules. Enroll to watch, and a lesson is marked complete when the video finishes.",
      },
      {
        id: "alg-page-study",
        slug: "study-plan",
        title: "Study plan",
        body: "Week 1 covers variables. Week 2 covers expressions. Week 3 covers graphs. Week 4 is review. After each lesson, rewrite the idea in your own words and try one similar problem.",
      },
      {
        id: "alg-page-after",
        slug: "after-you-finish",
        title: "After you finish",
        body: "Finish every lesson in Modules, then claim the certificate. Keep the reference notes for later equation work and for school revision.",
      },
    ],
    structureVersion: 2,
  },
};

export function courseGuideFor(
  slug: string,
  item: CatalogItem,
  lessons: CourseLesson[],
  overrides: Record<string, CourseGuide>,
) {
  const saved = overrides[slug];
  const seed = seedCourseGuides[slug];
  const base = saved ?? seed ?? generatedCourseGuide(item, lessons);
  const rawModules = base.modules.length > 0 ? base.modules : fallbackCourseModules(slug, item, lessons);
  const seedModules = seedCourseModules[slug];
  const savedHasNewStructure =
    saved?.structureVersion === 2 ||
    rawModules.some(
      (module) =>
        Array.isArray(module.topics) &&
        module.topics.some(
          (topic) => topic.subtopics.length > 0 || topic.sessions.some((session) => session.quiz.length > 0),
        ),
    );
  const modules = seedModules && !savedHasNewStructure ? seedModules : upgradeCourseModules(rawModules, lessons);
  const curriculum = modules.length > 0 ? curriculumFromModules(modules) : base.curriculum;
  return { ...base, modules, curriculum };
}

export function curriculumFromModules(modules: CourseModule[]): CurriculumModule[] {
  return modules.map((module) => ({
    id: module.id,
    title: module.title,
    summary: module.summary,
    topics: module.topics.map((topic) => ({
      id: topic.id,
      title: topic.title,
      points: [
        topic.explanation,
        ...topic.subtopics.map((subtopic) =>
          subtopic.explanation ? `${subtopic.title}: ${subtopic.explanation}` : subtopic.title,
        ),
      ].filter(Boolean),
    })),
  }));
}

export function coursePageHref(courseSlug: string, pageSlug: string, surface: "public" | "app") {
  const path = `/learn/courses/${courseSlug}/pages/${pageSlug}`;
  return surface === "app" ? `/dashboard/catalog${path}` : path;
}

export function courseDetailHref(courseSlug: string, surface: "public" | "app") {
  const path = `/learn/courses/${courseSlug}`;
  return surface === "app" ? `/dashboard/catalog${path}` : path;
}

export function normalizeGuideDraft(guide: CourseGuide): CourseGuide {
  return {
    agenda: guide.agenda
      .map((entry) => ({
        ...entry,
        title: entry.title.trim(),
        when: entry.when.trim(),
        detail: entry.detail.trim(),
      }))
      .filter((entry) => entry.title),
    modules: normalizeCourseModules(guide.modules),
    curriculum: curriculumFromModules(normalizeCourseModules(guide.modules)),
    notes: guide.notes
      .map((entry) => ({
        ...entry,
        title: entry.title.trim(),
        body: entry.body.trim(),
        link: entry.link.trim(),
      }))
      .filter((entry) => entry.title),
    pages: guide.pages
      .map((entry) => ({
        ...entry,
        title: entry.title.trim(),
        slug: slugify(entry.slug || entry.title) || uniquePageSlug(entry.title, guide.pages, entry.id),
        body: entry.body.trim(),
      }))
      .filter((entry) => entry.title && entry.slug && entry.slug !== "learn" && entry.slug !== "pages"),
    structureVersion: 2,
  };
}

export function topicsFromText(value: string): CurriculumTopic[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [title, ...rest] = line.split("|");
      return {
        id: `topic-${index + 1}-${slugify(title ?? "") || "item"}`,
        title: (title ?? "").trim(),
        points: rest.join("|").split(";").map((entry) => entry.trim()).filter(Boolean),
      };
    })
    .filter((topic) => topic.title);
}

export function topicsToText(topics: CurriculumTopic[]) {
  return topics
    .map((topic) => (topic.points.length > 0 ? `${topic.title} | ${topic.points.join("; ")}` : topic.title))
    .join("\n");
}
