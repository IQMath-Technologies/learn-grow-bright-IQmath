
interface FinishedSections {
  courses: boolean;
  liveSessions: boolean;
  workshops: boolean;
  mentorship: boolean;
  skillTests: boolean;
  coding: boolean;
  mockTests: boolean;
  placementPrep: boolean;
  mockInterviews: boolean;
  practiceTests: boolean;
  campusChallenges: boolean;
  articles: boolean;
  resumeBuilder: boolean;
  plans: boolean;
}

interface SiteConfig {
  name: string;
  legalName: string;
  tagline: string;
  logo: { src: string; width: number; height: number };
  finishedSections: FinishedSections;
  sampleLabel: string;
  showRecommendations: boolean;
  minimumAge: number;
}

/**
 * The one place for the platform's name, logo and launch scope.
 * Colours and fonts are tokens in src/styles.css.
 * The public web address is the APP_URL setting.
 */
export const siteConfig: SiteConfig = {
  name: "IQmath",
  legalName: "IQmath Technologies",
  tagline: "Learn, practise and compete in one place",
  logo: {
    src: "/iqmath-logo.png",
    width: 1266,
    height: 458,
  },

  /**
   * False: section is unfinished and displays the sample label.
   * True: section is finished and the label is removed.
   * All sections remain accessible regardless of these settings.
   */
  finishedSections: {
    courses: false,
    liveSessions: false,
    workshops: false,
    mentorship: false,
    skillTests: false,
    coding: false,
    mockTests: false,
    placementPrep: false,
    mockInterviews: false,
    practiceTests: false,
    campusChallenges: false,
    articles: false,
    resumeBuilder: false,
    plans: false,
  },

  /** Label displayed for unfinished sections. */
  sampleLabel: "Coming soon",

  /** Controls the Recommended for you popup. */
  showRecommendations: false,

  /** Youngest age allowed to enter a competition. */
  minimumAge: 18,
};

export function pageTitle(title: string) {
  return `${title} | ${siteConfig.legalName}`;
}

/** Existing pages that may contain sample data. */
const learningPaths = [
  "/learn",
  "/practice",
  "/resources",
  "/explore",
  "/search",
  "/pricing",
  "/refunds",
  "/careers",
  "/mentor",
  "/onboarding",
  "/share",
  "/u",
  "/dashboard/billing",
  "/dashboard/bookings",
  "/dashboard/catalog",
  "/dashboard/code-arena",
  "/dashboard/courses",
  "/dashboard/results",
  "/dashboard/saved",
];

/** Pages that do not display sample data. */
const finishedPaths = ["/onboarding", "/refunds"];

/** Maps visitor and dashboard addresses to their section switches. */
const sectionPaths: Record<keyof FinishedSections, string[]> = {
  courses: [
    "/learn/courses",
    "/dashboard/courses",
    "/dashboard/catalog/learn/courses",
  ],

  liveSessions: [
    "/learn/live",
    "/dashboard/catalog/learn/live",
  ],

  workshops: [
    "/learn/workshops",
    "/dashboard/catalog/learn/workshops",
  ],

  mentorship: [
    "/learn/mentorships",
    "/dashboard/catalog/learn/mentorships",
    "/mentor",
  ],

  skillTests: [
    "/practice/skills",
    "/dashboard/catalog/practice/skills",
  ],

coding: [
  "/practice/coding",
  "/resources/coding",
  "/dashboard/code-arena",
  "/dashboard/catalog/practice/coding",
  "/dashboard/catalog/resources/coding",
],

  mockTests: [
    "/practice/tests",
    "/dashboard/catalog/practice/tests",
  ],

  placementPrep: [
    "/practice/hiring",
    "/dashboard/catalog/practice/hiring",
  ],

  mockInterviews: [
    "/practice/interviews",
    "/dashboard/catalog/practice/interviews",
  ],

  practiceTests: [
    "/practice/bank",
  ],

  campusChallenges: [
    "/compete/campus",
    "/dashboard/catalog/compete/campus",
  ],

  articles: [
    "/resources/articles",
    "/dashboard/catalog/resources/articles",
  ],

  resumeBuilder: [
    "/resources/resume",
    "/dashboard/catalog/resources/resume",
  ],

  plans: [
    "/pricing",
    "/dashboard/billing",
  ],
};

function isUnder(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/**
 * Finds the matching section.
 * The longest matching address takes priority.
 */

function isSectionKey(
  section: string,
): section is keyof FinishedSections {
  return Object.prototype.hasOwnProperty.call(
    sectionPaths,
    section,
  );
}

export function getSectionForPath(
  pathname: string,
): keyof FinishedSections | undefined {
  let matchedSection: keyof FinishedSections | undefined;
  let longestMatch = 0;

  for (const section in sectionPaths) {
    if (!isSectionKey(section)) continue;

    for (const base of sectionPaths[section]) {
      if (
        isUnder(pathname, base) &&
        base.length > longestMatch
      ) {
        matchedSection = section;
        longestMatch = base.length;
      }
    }
  }

  return matchedSection;
}


/**
 * True when a page should display the sample label.
 * The optional second argument allows independent unit testing.
 */
export function isSamplePath(
  pathname: string,
  sections: FinishedSections = siteConfig.finishedSections,
) {
  if (finishedPaths.some((base) => isUnder(pathname, base))) {
    return false;
  }

  // Preserve existing sample-label behaviour.
  if (!learningPaths.some((base) => isUnder(pathname, base))) {
    return false;
  }

  const section = getSectionForPath(pathname);

  if (section !== undefined) {
    return !sections[section];
  }

  // Unmapped sample pages retain their existing label.
  return true;
}

/**
 * Preserves permanent redirects.
 * Section completion switches never restrict page access.
 */
export function redirectForHiddenPath(pathname: string) {
  if (isUnder(pathname, "/compete")) {
    return "/competitions";
  }

  if (isUnder(pathname, "/dashboard/registrations")) {
    return "/dashboard";
  }

  return null;
}
