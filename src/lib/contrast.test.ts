import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Reads the real design tokens, so changing a colour in globals.css re-checks accessibility.
const css = readFileSync(
  path.join(process.cwd(), "src/app/globals.css"),
  "utf8",
);

function token(name: string): string {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`Missing colour token --color-${name}`);
  return match[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const channel = (c: number) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratio(foreground: string, background: string): number {
  const [a, b] = [luminance(foreground), luminance(background)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// [text token, background token, minimum ratio, where it is used]
const TEXT: [string, string, string][] = [
  ["pine", "canvas", "body text"],
  ["olive", "canvas", "secondary text"],
  ["muted", "canvas", "helper text such as 'Nothing here'"],
  ["muted", "porcelain", "helper text on cards"],
  ["terracotta", "canvas", "the Tafole label and nav actions"],
  ["terracotta", "porcelain", "nav actions on the bottom bar"],
  ["porcelain", "terracotta", "the urgent button"],
  ["porcelain", "forest", "the primary button"],
  ["forest-ink", "forest-soft", "table badge"],
  ["status-ready", "status-ready-soft", "ready pill"],
  ["status-ordered", "status-ordered-soft", "new order pill"],
  ["status-empty", "status-empty-soft", "empty pill"],
  ["status-waiting-ink", "status-waiting-soft", "waiting pill"],
  ["terracotta-ink", "terracotta-soft", "bill and call pill"],
  ["status-error", "status-error-soft", "error messages"],
  ["olive", "stone", "inactive chips"],
];

describe("colour contrast (WCAG AA)", () => {
  for (const [fg, bg, where] of TEXT) {
    it(`${fg} on ${bg} is readable (${where})`, () => {
      expect(ratio(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("the keyboard focus ring is clearly visible on the page background", () => {
    expect(ratio(token("forest"), token("canvas"))).toBeGreaterThanOrEqual(3);
    expect(css).toMatch(
      /:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-forest\)/,
    );
  });

  it("respects the reduced-motion setting", () => {
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
});
