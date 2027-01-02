import type { ListingKind, ListingStatus } from "@/lib/catalog";

export interface CatalogPage {
  path: string;
  kind: ListingKind;
  title: string;
  description: string;
  statuses?: ListingStatus[];
}

export const catalogPages: CatalogPage[] = [
  {
    path: "learn/courses",
    kind: "course",
    title: "Courses",
    description: "Lessons you can take at your own pace.",
  },
  {
    path: "learn/live",
    kind: "live-course",
    title: "Live Sessions",
    description: "Scheduled classes with a teacher.",
    statuses: ["open", "upcoming", "live", "ended"],
  },
  {
    path: "learn/workshops",
    kind: "workshop",
    title: "Workshops",
    description: "Hands-on sessions with a trainer.",
  },
  {
    path: "learn/mentorships",
    kind: "mentorship",
    title: "Mentorship",
    description: "One-to-one time with a mentor.",
  },
  {
    path: "practice/skills",
    kind: "skill-topic",
    title: "Skill Assessments",
    description: "Short drills, one topic at a time.",
  },
  {
    path: "practice/tests",
    kind: "mock-test",
    title: "Mock Tests",
    description: "Timed tests with your score at the end.",
  },
  {
    path: "practice/hiring",
    kind: "hiring-track",
    title: "Placement Prep",
    description: "Practise a company's hiring process, round by round.",
  },
  {
    path: "practice/interviews",
    kind: "mock-interview",
    title: "Mock Interviews",
    description: "Practise an interview and get feedback.",
  },
  {
    path: "compete/competitions",
    kind: "competition",
    title: "Competitions",
    description: "Open challenges you can enter.",
  },
  {
    path: "compete/hackathons",
    kind: "hackathon",
    title: "Hackathons",
    description: "Build something in a weekend.",
  },
  {
    path: "compete/campus",
    kind: "campus",
    title: "Campus Challenges",
    description: "College contests and campus leagues.",
  },
  {
    path: "resources/articles",
    kind: "article",
    title: "Insights & Articles",
    description: "Short reads on studying, placements and careers.",
  },
  {
    path: "practice/coding",
    kind: "coding",
    title: "Coding Lab",
    description: "Problems to solve right in your browser.",
  },
];

export function catalogPageByPath(path: string) {
  return catalogPages.find((page) => page.path === path);
}
