interface SiteConfig {
  name: string;
  legalName: string;
  tagline: string;
  logo: { src: string; width: number; height: number };
  showLearningSections: boolean;
  sampleLabel: string;
  showRecommendations: boolean;
  minimumAge: number;
}

/**
 * The one place for the platform's name, logo and launch scope. Colours and fonts are tokens in
 * `src/styles.css`; the public web address is the `APP_URL` setting.
 */
export const siteConfig: SiteConfig = {
  name: "IQmath",
  legalName: "IQmath Technologies",
  tagline: "Learn, practice and compete in one place",
  logo: { src: "/iqmath-logo.png", width: 1266, height: 458 },
  /**
   * Courses, practice, mentorship, resources, plans and public profiles still run on sample data
   * stored in the browser. While this is false their pages redirect and nothing links to them.
   */
  showLearningSections: true,
  /**
   * Shown beside every section that still runs on sample data, for example "Coming soon".
   * Leave it empty to show no label.
   */
  sampleLabel: "Coming soon",
  /** The "Recommended for you" popup. Off while the courses it suggests are sample data. */
  showRecommendations: false,
  /** Youngest age allowed to enter a competition. Under 18 needs parental consent in India. */
  minimumAge: 18,
};

export function pageTitle(title: string) {
  return `${title} | ${siteConfig.legalName}`;
}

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

const learningAdminPaths = [
  "/admin/add-admits",
  "/admin/assignments",
  "/admin/catalog",
  "/admin/code-arena",
  "/admin/course",
  "/admin/courses",
  "/admin/create-course",
  "/admin/inbox",
  "/admin/listings",
  "/admin/messages",
  "/admin/promo-codes",
  "/admin/question-bank",
  "/admin/settings",
  "/admin/students",
];

function isUnder(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** Pages from the list above that hold no sample data of their own. */
const finishedPaths = ["/onboarding", "/refunds"];

/** True for a page that still shows sample data, so the page can say so. */
export function isSamplePath(pathname: string) {
  const under = (base: string) => isUnder(pathname, base);
  return learningPaths.some(under) && !finishedPaths.some(under);
}

/** Where to send a visitor who opens a page that is switched off, or null when the page is on. */
export function redirectForHiddenPath(pathname: string) {
  // The sample competition pages are replaced by /competitions whatever the setting.
  if (isUnder(pathname, "/compete")) return "/competitions";
  if (isUnder(pathname, "/dashboard/registrations")) return "/dashboard";
  if (siteConfig.showLearningSections) return null;
  if (learningAdminPaths.some((base) => isUnder(pathname, base))) return "/admin";
  if (learningPaths.some((base) => isUnder(pathname, base))) {
    return pathname.startsWith("/dashboard") ? "/dashboard" : "/";
  }
  return null;
}
