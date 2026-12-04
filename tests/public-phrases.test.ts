import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// This repository is public. No dataset may tie Alyrova to the founder's own office, trust or family.
// The same list guards alyrova.com in alyrova/cloud (apps/web/src/content/public-phrases.test.ts).
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const banned = [
  /whittle/i,
  /instance[ -]0\b/i,
  /founder['’]?s (own )?(family )?office/i,
  /founder['’]?s own money/i,
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? files(full) : [full];
  });
}

describe("public phrases", () => {
  it("keeps founder-tied names out of every dataset and doc", () => {
    const hits: string[] = [];
    for (const file of [...files(path.join(root, "datasets")), path.join(root, "README.md")]) {
      const text = readFileSync(file, "utf8");
      for (const re of banned) if (re.test(text)) hits.push(`${path.relative(root, file)}: ${re}`);
    }
    expect(hits).toEqual([]);
  });
});
