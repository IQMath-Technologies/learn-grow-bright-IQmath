export type HiringRoundKind = "test" | "interview";

export interface HiringSkill {
  title: string;
  href: string;
}

export interface HiringRound {
  id: string;
  title: string;
  kind: HiringRoundKind;
  questions: number;
  minutes: number;
  summary: string;
}

export interface HiringTrack {
  slug: string;
  title: string;
  employers: string[];
  rounds: HiringRound[];
  skills: HiringSkill[];
}

export interface InterviewPrompt {
  id: string;
  prompt: string;
}

export const HIRING_PASS_PERCENT = 60;

export const interviewSlots = ["2027-01-15 18:00 IST", "2027-01-16 11:00 IST", "2027-01-17 16:30 IST"] as const;

export const hiringTracks: Record<string, HiringTrack> = {
  "software-engineer-track": {
    slug: "software-engineer-track",
    title: "Software Engineer",
    employers: [
      "Campus IT services",
      "Product engineering",
      "Cloud platforms",
      "Enterprise software",
      "Startup engineering",
    ],
    rounds: [
      {
        id: "aptitude",
        title: "Aptitude, Reasoning & Verbal",
        kind: "test",
        questions: 8,
        minutes: 15,
        summary: "Timed questions in the same format as a campus screen.",
      },
      {
        id: "technical-mcq",
        title: "Software Engineering MCQ",
        kind: "test",
        questions: 6,
        minutes: 20,
        summary: "Timed questions on programming and software basics.",
      },
      {
        id: "problem-solving",
        title: "Coding Problem Solving",
        kind: "test",
        questions: 8,
        minutes: 20,
        summary: "Timed questions on data structures and complexity.",
      },
      {
        id: "technical-interview",
        title: "Software Engineering Interview",
        kind: "interview",
        questions: 4,
        minutes: 30,
        summary: "Scheduled technical interview after the test rounds.",
      },
      {
        id: "hr-interview",
        title: "HR Interview",
        kind: "interview",
        questions: 4,
        minutes: 20,
        summary: "Scheduled HR interview after the technical interview.",
      },
    ],
    skills: [
      { title: "Percentages", href: "/practice/skills/percentages" },
      { title: "Campus Aptitude Mock", href: "/practice/tests/campus-aptitude-mock" },
      { title: "Two Sum Pairs", href: "/practice/coding/two-sum-pairs" },
    ],
  },
};

export const standaloneInterviews: Record<
  string,
  { title: string; minutes: number; prompts: InterviewPrompt[] }
> = {
  "technical-interview": {
    title: "Technical Mock Interview",
    minutes: 45,
    prompts: [
      { id: "ti1", prompt: "Walk through a project you built and the problem it solved." },
      { id: "ti2", prompt: "How would you find a bug that appears only in production?" },
      { id: "ti3", prompt: "Explain a data structure you would use for undo and redo." },
      { id: "ti4", prompt: "How do you decide between a simple solution and a faster one?" },
    ],
  },
  "hr-interview": {
    title: "HR Mock Interview",
    minutes: 30,
    prompts: [
      { id: "hi1", prompt: "Tell me about yourself and why this role interests you." },
      { id: "hi2", prompt: "Describe a time you worked through a disagreement in a team." },
      { id: "hi3", prompt: "What would you want to learn in your first three months?" },
      { id: "hi4", prompt: "How do you handle a deadline that starts to slip?" },
    ],
  },
};

export function hiringTrack(slug: string) {
  return hiringTracks[slug];
}

export function hiringRound(slug: string, roundId: string) {
  return hiringTrack(slug)?.rounds.find((round) => round.id === roundId);
}

export function hiringResultId(trackSlug: string, roundId: string) {
  return `hiring:${trackSlug}:${roundId}`;
}

export function interviewBookingId(scope: string, roundId: string) {
  return `interview:${scope}:${roundId}`;
}

export function interviewPrompts(trackSlug: string, roundId: string): InterviewPrompt[] {
  if (roundId === "hr-interview") return standaloneInterviews["hr-interview"]?.prompts ?? [];
  const standalone = standaloneInterviews[trackSlug]?.prompts;
  if (standalone) return standalone;
  return standaloneInterviews["technical-interview"]?.prompts ?? [];
}
