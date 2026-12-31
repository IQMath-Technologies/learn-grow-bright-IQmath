
import { describe, expect, it } from "vitest";

import {
  isSamplePath,
  redirectForHiddenPath,
  siteConfig,
} from "../lib/site-config";

const allOff = {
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
};

const sectionPaths = [
  "/learn/courses",
  "/learn/live",
  "/learn/workshops",
  "/learn/mentorships",
  "/practice/skills",
  "/practice/coding",
  "/practice/tests",
  "/practice/hiring",
  "/practice/interviews",
  "/practice/bank",
  "/dashboard/catalog/compete/campus",
  "/resources/articles",
  "/resources/resume",
  "/pricing",
  "/dashboard/billing",
  "/dashboard/catalog/practice/skills",
  "/dashboard/catalog/learn/courses",
];

describe("Section completion switches", () => {
  it("defaults all 14 section switches to false", () => {
    expect(siteConfig.finishedSections).toEqual(allOff);
  });

  it("shows the sample label for all unfinished sections", () => {
    for (const path of sectionPaths) {
      expect(isSamplePath(path, allOff), path).toBe(true);
    }
  });

  it("removes only the practice tests section label", () => {
    const switches = {
      ...allOff,
      practiceTests: true,
    };

    for (const path of sectionPaths) {
      expect(isSamplePath(path, switches), path).toBe(
        path !== "/practice/bank",
      );
    }

    expect(isSamplePath("/practice", switches)).toBe(true);
  });

  it("removes skill test labels on public and dashboard pages", () => {
    const switches = {
      ...allOff,
      skillTests: true,
    };

    expect(isSamplePath("/practice/skills", switches)).toBe(false);

    expect(
      isSamplePath("/dashboard/catalog/practice/skills", switches),
    ).toBe(false);

    expect(isSamplePath("/learn", switches)).toBe(true);
    expect(isSamplePath("/pricing", switches)).toBe(true);
    expect(isSamplePath("/practice/coding", switches)).toBe(true);
  });

  it("preserves pages that do not have sample labels", () => {
    expect(isSamplePath("/refunds", allOff)).toBe(false);
    expect(isSamplePath("/onboarding", allOff)).toBe(false);
    expect(isSamplePath("/competitions", allOff)).toBe(false);
  });
});

describe("Permanent redirects", () => {
  it("keeps unfinished section pages accessible", () => {
    for (const path of sectionPaths) {
      expect(redirectForHiddenPath(path), path).toBeNull();
    }

    expect(
      redirectForHiddenPath("/admin/question-bank"),
    ).toBeNull();
  });

  it("redirects old competition pages to competitions", () => {
    expect(redirectForHiddenPath("/compete")).toBe("/competitions");

    expect(
      redirectForHiddenPath("/compete/hackathons"),
    ).toBe("/competitions");
  });

  it("redirects dashboard registrations to dashboard", () => {
    expect(
      redirectForHiddenPath("/dashboard/registrations"),
    ).toBe("/dashboard");
  });
});
