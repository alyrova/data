import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// This repository is public. No dataset may tie Alyrova to the founder's own office, trust or family.
// alyrova/cloud has the same guard (apps/web/src/content/public-phrases.test.ts). Private names are
// held as the first 16 hex characters of SHA-256 of each lower-case word run, so no name is written
// here. The last hash is a canary ("alyrova canary phrase") that proves the matching works.
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const bannedHashes = new Set([
  "aa8e29fc62fcf8af",
  "15eafcdb1f2d573d",
  "24fda9a63231d8a2",
  "935afb18f3242a09",
]);
const banned = [/instance[ -]0\b/i, /founder['’]?s (own )?(family )?office/i, /founder['’]?s own money/i];

const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);

/** True when any run of 1 to 5 words in the text hashes to a banned name. */
function namesPrivate(text: string): boolean {
  const words = text
    .normalize("NFKC")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  for (let i = 0; i < words.length; i++)
    for (let n = 1; n <= 5 && i + n <= words.length; n++)
      if (bannedHashes.has(hash(words.slice(i, i + n).join(" ")))) return true;
  return false;
}

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? files(full) : [full];
  });
}

describe("public phrases", () => {
  it("can fail: the canary is caught and plain text passes", () => {
    expect(namesPrivate("An Alyrova canary phrase.")).toBe(true);
    expect(namesPrivate("Open data from government sources.")).toBe(false);
  });

  it("keeps founder-tied names out of every dataset and doc", () => {
    const hits: string[] = [];
    for (const file of [...files(path.join(root, "datasets")), path.join(root, "README.md")]) {
      const text = readFileSync(file, "utf8");
      if (namesPrivate(text)) hits.push(`${path.relative(root, file)}: a private name`);
      for (const re of banned) if (re.test(text)) hits.push(`${path.relative(root, file)}: ${re}`);
    }
    expect(hits).toEqual([]);
  });
});
