import {
  leftoverSampleListings,
  readCatalogOverrides,
  withoutLeftoverSamples,
  writeCatalogOverrides,
  type CatalogOverrides,
} from "@/lib/catalog-store";
import { readContentOverrides, writeContentOverrides } from "@/lib/content-store";
import { readExtras, writeExtras } from "@/lib/lms-extras";
import { readLms, writeLms } from "@/lib/lms-store";

const PURGE_KEY = "iqmath.sample-catalog-cleared-v2";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function stringList(value: unknown) {
  return Array.isArray(value) ? value.filter((entry) => typeof entry === "string") : [];
}

function keepId(id: string, keepIds: Set<string>, leftoverIds: Set<string>) {
  return keepIds.has(id) && !leftoverIds.has(id);
}

function keepResult(testId: string, keepIds: Set<string>, keepSlugs: Set<string>) {
  if (keepIds.has(testId) || keepSlugs.has(testId)) return true;
  for (const slug of keepSlugs) {
    if (testId.includes(slug)) return true;
  }
  return false;
}

function purgeActivity(keepIds: Set<string>, keepSlugs: Set<string>, leftoverIds: Set<string>) {
  const keys: string[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key && key.startsWith("iqmath.activity.")) keys.push(key);
  }
  for (const key of keys) {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (!isRecord(parsed)) continue;
      const bookings = Array.isArray(parsed["bookings"])
        ? parsed["bookings"].filter((entry) => {
            if (!isRecord(entry) || typeof entry["itemId"] !== "string") return false;
            const itemId = entry["itemId"];
            if (keepId(itemId, keepIds, leftoverIds)) return true;
            return keepResult(itemId, keepIds, keepSlugs);
          })
        : [];
      const results = Array.isArray(parsed["results"])
        ? parsed["results"].filter((entry) => {
            if (!isRecord(entry) || typeof entry["testId"] !== "string") return false;
            return keepResult(entry["testId"], keepIds, keepSlugs);
          })
        : [];
      const completedLessons: Record<string, string[]> = {};
      if (isRecord(parsed["completedLessons"])) {
        for (const [courseId, lessons] of Object.entries(parsed["completedLessons"])) {
          if (keepId(courseId, keepIds, leftoverIds)) completedLessons[courseId] = stringList(lessons);
        }
      }
      const comments: Record<string, string[]> = {};
      if (isRecord(parsed["comments"])) {
        for (const [itemId, notes] of Object.entries(parsed["comments"])) {
          if (keepId(itemId, keepIds, leftoverIds)) comments[itemId] = stringList(notes);
        }
      }
      const skillUsed: Record<string, number> = {};
      if (isRecord(parsed["skillUsed"])) {
        for (const [itemId, count] of Object.entries(parsed["skillUsed"])) {
          if (keepId(itemId, keepIds, leftoverIds) && typeof count === "number") skillUsed[itemId] = count;
        }
      }
      localStorage.setItem(
        key,
        JSON.stringify({
          ...parsed,
          saved: stringList(parsed["saved"]).filter((id) => keepId(id, keepIds, leftoverIds)),
          enrolled: stringList(parsed["enrolled"]).filter((id) => keepId(id, keepIds, leftoverIds)),
          registrations: stringList(parsed["registrations"]).filter((id) => keepId(id, keepIds, leftoverIds)),
          recentlyViewed: stringList(parsed["recentlyViewed"]).filter((id) => keepId(id, keepIds, leftoverIds)),
          likedArticles: stringList(parsed["likedArticles"]).filter((id) => keepId(id, keepIds, leftoverIds)),
          codingUsed: stringList(parsed["codingUsed"]).filter((id) => keepId(id, keepIds, leftoverIds)),
          articlesUsed: stringList(parsed["articlesUsed"]).filter((id) => keepId(id, keepIds, leftoverIds)),
          testsUsed: stringList(parsed["testsUsed"]).filter((id) => keepId(id, keepIds, leftoverIds)),
          hiringUsed: stringList(parsed["hiringUsed"]).filter((id) => keepId(id, keepIds, leftoverIds)),
          bookings,
          results,
          completedLessons,
          comments,
          skillUsed,
          notifications: [],
          ...(key === "iqmath.activity.demo-asha"
            ? {
                streak: 1,
                activeDays: [new Date().toISOString().slice(0, 10)],
                dayCounts: { [new Date().toISOString().slice(0, 10)]: 1 },
              }
            : {}),
        }),
      );
    } catch {
      continue;
    }
  }
}

export function purgeLeftoverSampleState(): CatalogOverrides {
  const storedOverrides = readCatalogOverrides();
  if (localStorage.getItem(PURGE_KEY) === "1") return storedOverrides;

  const leftover = leftoverSampleListings(storedOverrides);
  const nextOverrides = withoutLeftoverSamples(storedOverrides);
  writeCatalogOverrides(nextOverrides);

  const leftoverIds = new Set(leftover.map((item) => item.id));
  const leftoverSlugs = new Set(leftover.map((item) => item.slug));
  leftoverSlugs.add("algebra-foundations");
  leftoverSlugs.add("python-basics-lms");
  const keepIds = new Set(nextOverrides.extras.map((item) => item.id));
  const keepSlugs = new Set(nextOverrides.extras.map((item) => item.slug));
  const keepSlug = (slug: string) => keepSlugs.has(slug) && !leftoverSlugs.has(slug);

  const nextContent = readContentOverrides();
  writeContentOverrides({
    ...nextContent,
    skills: Object.fromEntries(Object.entries(nextContent.skills).filter(([slug]) => keepSlug(slug))),
    tests: Object.fromEntries(Object.entries(nextContent.tests).filter(([slug]) => keepSlug(slug))),
    coding: Object.fromEntries(Object.entries(nextContent.coding).filter(([slug]) => keepSlug(slug))),
    articles: Object.fromEntries(Object.entries(nextContent.articles).filter(([slug]) => keepSlug(slug))),
    courses: Object.fromEntries(Object.entries(nextContent.courses).filter(([slug]) => keepSlug(slug))),
    courseGuides: Object.fromEntries(Object.entries(nextContent.courseGuides).filter(([slug]) => keepSlug(slug))),
    liveGuides: Object.fromEntries(Object.entries(nextContent.liveGuides).filter(([slug]) => keepSlug(slug))),
    eventGuides: Object.fromEntries(Object.entries(nextContent.eventGuides).filter(([slug]) => keepSlug(slug))),
  });

  const lms = readLms();
  const challenges = lms.challenges.filter((entry) => keepId(entry.courseId, keepIds, leftoverIds));
  const arenas = lms.arenas.filter((entry) => !entry.title.toLowerCase().includes("lms"));
  writeLms({
    ...lms,
    courses: Object.fromEntries(
      Object.entries(lms.courses).filter(([id]) => keepId(id, keepIds, leftoverIds)),
    ),
    challenges,
    enrollments: lms.enrollments.filter((entry) => keepId(entry.courseId, keepIds, leftoverIds)),
    solves: lms.solves.filter((entry) => challenges.some((challenge) => challenge.id === entry.challengeId)),
    arenas,
    arenaResults: lms.arenaResults.filter((entry) => arenas.some((arena) => arena.id === entry.testId)),
  });

  const extras = readExtras();
  writeExtras({
    ...extras,
    promos: extras.promos.filter((entry) => !entry.courseId || keepId(entry.courseId, keepIds, leftoverIds)),
    submissions: extras.submissions.filter((entry) => keepId(entry.courseId, keepIds, leftoverIds)),
    certificates: extras.certificates.filter((entry) => keepId(entry.courseId, keepIds, leftoverIds)),
    assessments: extras.assessments.filter((entry) => keepId(entry.courseId, keepIds, leftoverIds)),
    seq: Object.fromEntries(Object.entries(extras.seq).filter(([courseId]) => keepId(courseId, keepIds, leftoverIds))),
  });

  purgeActivity(keepIds, keepSlugs, leftoverIds);
  localStorage.setItem(PURGE_KEY, "1");
  return nextOverrides;
}
