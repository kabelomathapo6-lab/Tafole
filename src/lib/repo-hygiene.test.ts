import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// Catches the kind of accident that is easy to make with `git add -A`: a document, archive,
// spreadsheet, log or key file that has nothing to do with the app ends up in a public repository.
const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean);

describe("repository hygiene", () => {
  it("contains no documents, archives, spreadsheets, logs or key files", () => {
    const unwanted = tracked.filter((file) =>
      /\.(pdf|docx?|xlsx?|csv|zip|rar|7z|log|pem|key|p12|pfx|sqlite|db)$/i.test(
        file,
      ),
    );
    expect(unwanted).toEqual([]);
  });

  it("never tracks environment files with real values", () => {
    const envFiles = tracked.filter(
      (file) =>
        /(^|\/)\.env(\..+)?$/.test(file) && !file.endsWith(".env.example"),
    );
    expect(envFiles).toEqual([]);
  });

  it("keeps docs/screenshots to the images the README shows", () => {
    const stray = tracked.filter(
      (file) =>
        file.startsWith("docs/screenshots/") && !/\.(png|jpe?g)$/i.test(file),
    );
    expect(stray).toEqual([]);
  });
});
