import type { Access } from "@/lib/site-data";

export type AreaId = "learn" | "practice" | "compete" | "resources";

export type ListingKind =
  | "course"
  | "live-course"
  | "workshop"
  | "mentorship"
  | "skill-topic"
  | "mock-test"
  | "hiring-track"
  | "mock-interview"
  | "competition"
  | "hackathon"
  | "campus"
  | "article"
  | "coding"
  | "resume-template";

export type ListingStatus = "open" | "upcoming" | "live" | "ended" | "recorded";

export interface Faq {
  q: string;
  a: string;
}

export interface CatalogItem {
  id: string;
  slug: string;
  kind: ListingKind;
  area: AreaId;
  title: string;
  organiser: string;
  summary: string;
  description: string;
  access: Access;
  priceInr: number;
  category: string;
  level: string;
  language: string;
  duration: string;
  rating: number;
  mode: "online" | "offline" | "hybrid";
  status: ListingStatus;
  tags: string[];
  banner: string;
  featured: boolean;
  whatYouGet: string[];
  eligibility: string;
  faqs: Faq[];
  startsOn?: string;
  endsOn?: string;
  seatsLeft?: number;
  prize?: string;
  teamSize?: string;
  premium?: boolean;
  imageUrl?: string;
  authorTitle?: string;
  authorBio?: string;
  authorImage?: string;
}

export const kindLabels: Record<ListingKind, string> = {
  course: "Course",
  "live-course": "Live Class",
  workshop: "Workshop",
  mentorship: "Mentorship",
  "skill-topic": "Skill Practice",
  "mock-test": "Mock Test",
  "hiring-track": "Hiring Practice",
  "mock-interview": "Mock Interview",
  competition: "Competition",
  hackathon: "Hackathon",
  campus: "Campus Challenge",
  article: "Article",
  coding: "Coding Practice",
  "resume-template": "Resume Builder",
};

export const kindPaths: Record<ListingKind, string> = {
  course: "/learn/courses",
  "live-course": "/learn/live",
  workshop: "/learn/workshops",
  mentorship: "/learn/mentorships",
  "skill-topic": "/practice/skills",
  "mock-test": "/practice/tests",
  "hiring-track": "/practice/hiring",
  "mock-interview": "/practice/interviews",
  competition: "/compete/competitions",
  hackathon: "/compete/hackathons",
  campus: "/compete/campus",
  article: "/resources/articles",
  coding: "/practice/coding",
  "resume-template": "/resources/resume",
};

const defaultFaqs: Faq[] = [
  {
    q: "Do I need an account?",
    a: "You can browse as a guest. Sign in to enroll, register, attempt or book.",
  },
];

function item(
  data: Omit<CatalogItem, "faqs" | "whatYouGet" | "eligibility" | "featured" | "language"> &
    Partial<Pick<CatalogItem, "faqs" | "whatYouGet" | "eligibility" | "featured" | "language">>,
): CatalogItem {
  return {
    language: "English",
    featured: false,
    eligibility: "Open to school students, college students and working learners.",
    whatYouGet: ["Clear outcomes", "Progress you can track", "A next step after you finish"],
    faqs: defaultFaqs,
    ...data,
  };
}

export const catalog: CatalogItem[] = [
  item({
    id: "c1",
    slug: "algebra-foundations",
    kind: "course",
    area: "learn",
    title: "Algebra Foundations",
    organiser: "IQmath Faculty",
    summary: "Build confident algebra for school exams and later problem solving.",
    description:
      "A structured course covering expressions, equations, graphs and word problems, with short lessons and checkpoints.",
    access: "free-paid",
    priceInr: 0,
    category: "Mathematics",
    level: "Beginner",
    duration: "4 weeks",
    rating: 4.6,
    mode: "online",
    status: "open",
    tags: ["algebra", "school", "free"],
    banner: "from-primary to-navy",
    featured: true,
    whatYouGet: ["Short lessons", "Practice checkpoints", "Certificate of completion"],
  }),
  item({
    id: "lc1",
    slug: "live-quant-clinic",
    kind: "live-course",
    area: "learn",
    title: "Live Quant Clinic",
    organiser: "Meera Iyer",
    summary: "A four-week live quant clinic with weekly mentor classes and one intro session.",
    description:
      "Join a weekly live class for campus quant. Each session covers a set topic, a timed drill and a mentor review. Paid plan, with one free intro session.",
    access: "paid",
    priceInr: 2999,
    category: "Aptitude",
    level: "Intermediate",
    duration: "4 weeks live",
    rating: 4.6,
    mode: "online",
    status: "upcoming",
    tags: ["quant", "live", "mentor"],
    banner: "from-primary to-navy",
    featured: true,
    startsOn: "2027-01-12",
    seatsLeft: 18,
    imageUrl: "/topics/live-quant-clinic.jpg",
    authorTitle: "Quant mentor",
    authorBio:
      "Meera Iyer leads campus quant clinics. She coaches number sense, percentages, ratios and data interpretation for placement papers.",
    authorImage: "/topics/ananya-shah.jpg",
    whatYouGet: ["Weekly live class", "Timed quant drills", "Mentor review after each session", "Intro session before you join"],
  }),
  item({
    id: "w1",
    slug: "weekend-interview-workshop",
    kind: "workshop",
    area: "learn",
    title: "Weekend Interview Workshop",
    organiser: "IQmath Careers",
    summary: "Two-hour live workshop on answering aptitude and HR questions.",
    description: "Register, add the session to your calendar, then join when it goes live.",
    access: "free-paid",
    priceInr: 0,
    category: "Careers",
    level: "Beginner",
    duration: "2 hours",
    rating: 4.3,
    mode: "online",
    status: "upcoming",
    tags: ["workshop", "interview"],
    banner: "from-brand-green-ink to-primary",
    featured: true,
    startsOn: "2027-01-04",
    endsOn: "2027-01-02",
    seatsLeft: 42,
    imageUrl: "/topics/weekend-interview-workshop.jpg",
  }),
  item({
    id: "m1",
    slug: "ananya-shah",
    kind: "mentorship",
    area: "learn",
    title: "Ananya Shah · Quant mentor",
    organiser: "IQmath Mentors",
    summary: "Placement quant, mock interviews and weekly study plans.",
    description:
      "Quant mentoring for campus hiring, with mock interviews and weekly study plans. Book a session after signing in.",
    access: "paid",
    priceInr: 799,
    category: "Aptitude",
    level: "All levels",
    duration: "45 min session",
    rating: 4.9,
    mode: "online",
    status: "open",
    tags: ["mentor", "quant"],
    banner: "from-primary to-navy",
    featured: true,
  }),
];
