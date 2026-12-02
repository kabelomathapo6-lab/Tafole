import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const readme = readFileSync(path.join(root, "README.md"), "utf8");

describe("README", () => {
  it("only shows screenshots that exist in the repo", () => {
    const images = [...readme.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(
      (m) => m[1],
    );
    expect(images.length).toBeGreaterThan(0);
    const missing = images.filter(
      (src) => !/^https?:/.test(src) && !existsSync(path.join(root, src)),
    );
    expect(missing).toEqual([]);
  });

  it("links to the documents the capstone brief asks for", () => {
    for (const target of [
      "BUSINESS.md",
      "docs/PRD.md",
      "docs/designs/",
      "IMPLEMENTATION_PLAN.md",
    ]) {
      expect(readme).toContain(`](${target})`);
      expect(existsSync(path.join(root, target))).toBe(true);
    }
  });

  it("has no unfinished placeholders", () => {
    expect(readme).not.toMatch(/\bTBD\b/);
  });
});
