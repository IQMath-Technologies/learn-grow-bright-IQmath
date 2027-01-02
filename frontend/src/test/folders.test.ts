import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("folders", () => {
  it("keeps code in frontend and backend, not in the old folders", () => {
    const old = execFileSync("git", ["ls-files", "src", "public", "drizzle", "scripts"], { encoding: "utf8" });
    expect(old.trim()).toBe("");
  });
});
