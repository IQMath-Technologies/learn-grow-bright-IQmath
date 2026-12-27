import type { CatalogItem } from "@/lib/catalog";

export interface LiveAgendaItem {
  id: string;
  title: string;
  when: string;
  detail: string;
}

export interface LiveStructureTopic {
  id: string;
  title: string;
  detail: string;
}

export interface LiveStructureModule {
  id: string;
  title: string;
  summary: string;
  topics: LiveStructureTopic[];
}

export interface LiveNote {
  id: string;
  title: string;
  body: string;
  link: string;
}

export interface LiveSessionGuide {
  agenda: LiveAgendaItem[];
  modules: LiveStructureModule[];
  notes: LiveNote[];
}

export interface LiveConsultant {
  name: string;
  title: string;
  bio: string;
  email: string;
  phone: string;
  image: string;
}

export const seedLiveConsultant: LiveConsultant = {
  name: "Demo Consultant",
  title: "Live session consultant",
  bio: "Ask for session timings, fees and seat details, then send your registration. The consultant follows up with the next steps.",
  email: "live.consultant@iqmath.test",
  phone: "9000000000",
  image: "/topics/rohan-mehta.jpg",
};

export const seedLiveGuides: Record<string, LiveSessionGuide> = {
  "live-quant-clinic": {
    agenda: [
      {
        id: "lqc-a1",
        title: "Intro clinic",
        when: "Week 1",
        detail: "Meet the mentor, review the four-week plan and take a short number-sense warm-up.",
      },
      {
        id: "lqc-a2",
        title: "Percentages and ratios",
        when: "Week 2",
        detail: "Work live problems on percentages, ratios and averages with timed drills.",
      },
      {
        id: "lqc-a3",
        title: "Data interpretation",
        when: "Week 3",
        detail: "Read tables and charts, then solve mixed sets with the mentor.",
      },
      {
        id: "lqc-a4",
        title: "Mixed quant clinic",
        when: "Week 4",
        detail: "Combine the topics in a live mock and review the common mistakes.",
      },
    ],
    modules: [
      {
        id: "lqc-m1",
        title: "Number sense",
        summary: "Build speed on the number work that shows up in campus quant papers.",
        topics: [
          { id: "lqc-t1", title: "Number systems", detail: "Factors, remainders and last-digit shortcuts." },
          { id: "lqc-t2", title: "Percentages", detail: "Percentage change, successive change and reverse percentages." },
        ],
      },
      {
        id: "lqc-m2",
        title: "Applied quant",
        summary: "Apply ratios and averages to word problems, then read data sets quickly.",
        topics: [
          { id: "lqc-t3", title: "Ratios and averages", detail: "Mixture, partnership and weighted average problems." },
          { id: "lqc-t4", title: "Charts and tables", detail: "Extract values, compare sets and avoid unit mistakes." },
        ],
      },
    ],
    notes: [
      {
        id: "lqc-n1",
        title: "Quant clinic formula sheet",
        body: "Keep this sheet beside you during the live drills for percentage and ratio identities.",
        link: "/learn/live/live-quant-clinic",
      },
    ],
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAgendaItem(value: unknown): value is LiveAgendaItem {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["when"] === "string" &&
    typeof value["detail"] === "string"
  );
}

function isTopic(value: unknown): value is LiveStructureTopic {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["detail"] === "string"
  );
}

function isModule(value: unknown): value is LiveStructureModule {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["summary"] === "string" &&
    Array.isArray(value["topics"]) &&
    value["topics"].every(isTopic)
  );
}

function isNote(value: unknown): value is LiveNote {
  return (
    isRecord(value) &&
    typeof value["id"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["body"] === "string" &&
    typeof value["link"] === "string"
  );
}

export function isLiveSessionGuide(value: unknown): value is LiveSessionGuide {
  return (
    isRecord(value) &&
    Array.isArray(value["agenda"]) &&
    value["agenda"].every(isAgendaItem) &&
    Array.isArray(value["modules"]) &&
    value["modules"].every(isModule) &&
    Array.isArray(value["notes"]) &&
    value["notes"].every(isNote)
  );
}

export function isLiveConsultant(value: unknown): value is LiveConsultant {
  return (
    isRecord(value) &&
    typeof value["name"] === "string" &&
    typeof value["title"] === "string" &&
    typeof value["bio"] === "string" &&
    typeof value["email"] === "string" &&
    typeof value["phone"] === "string" &&
    typeof value["image"] === "string"
  );
}

export function readLiveGuides(value: unknown): Record<string, LiveSessionGuide> {
  if (!isRecord(value)) return {};
  const next: Record<string, LiveSessionGuide> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isLiveSessionGuide(entry)) next[key] = entry;
  }
  return next;
}

export function generatedLiveGuide(item: CatalogItem): LiveSessionGuide {
  return {
    agenda: [
      {
        id: `${item.slug}-week-1`,
        title: "First live class",
        when: item.startsOn ?? "Week 1",
        detail: item.summary,
      },
    ],
    modules: [
      {
        id: `${item.slug}-overview`,
        title: "Session overview",
        summary: item.description,
        topics: item.whatYouGet.map((entry, index) => ({
          id: `${item.slug}-topic-${index + 1}`,
          title: entry,
          detail: entry,
        })),
      },
    ],
    notes: [],
  };
}

export function liveGuideFor(
  slug: string,
  item: CatalogItem,
  saved: Record<string, LiveSessionGuide>,
): LiveSessionGuide {
  return saved[slug] ?? seedLiveGuides[slug] ?? generatedLiveGuide(item);
}

export function liveConsultantFor(saved: LiveConsultant | null): LiveConsultant {
  return saved ?? seedLiveConsultant;
}

export function authorImageFor(item: CatalogItem) {
  return item.authorImage?.trim() || "/topics/ananya-shah.jpg";
}
