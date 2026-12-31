import { describe, expect, it } from "vitest";

import { isPopupPath, nextPopupDelay, POPUP_INTERVAL_MS } from "@/lib/popup-schedule";

describe("popup schedule", () => {
  it("spaces popups 15 minutes apart", () => {
    expect(POPUP_INTERVAL_MS).toBe(15 * 60 * 1000);
    expect(nextPopupDelay(null, 1_000, 1_200)).toBe(1_200);
    expect(nextPopupDelay({ shownAt: 0, wave: 0 }, 60_000, 1_200)).toBe(14 * 60 * 1000);
    expect(nextPopupDelay({ shownAt: 0, wave: 0 }, POPUP_INTERVAL_MS, 1_200)).toBe(1_200);
  });

  it("skips course pages", () => {
    expect(isPopupPath("/")).toBe(true);
    expect(isPopupPath("/learn/courses")).toBe(true);
    expect(isPopupPath("/learn/courses/algebra-foundations")).toBe(false);
    expect(isPopupPath("/learn/courses/algebra-foundations/learn")).toBe(false);
    expect(isPopupPath("/learn/live/quant-clinic")).toBe(false);
    expect(isPopupPath("/dashboard/catalog/learn/courses/algebra-foundations")).toBe(false);
    expect(isPopupPath("/share/courses/c1")).toBe(false);
  });
});
