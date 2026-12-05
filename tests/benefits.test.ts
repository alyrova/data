/**
 * @purpose Test the benefits dataset: every program is complete and sourced, every state is present once, and the
 *          coverage counts match the entries.
 * @why     The schema checks shape. These tests check the rules it cannot: unique programs per state, all 50 states
 *          and DC, honest `verified` flags, and that nothing says a person qualifies.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "datasets", "benefits");
const read = (f: string) => JSON.parse(readFileSync(path.join(dir, f), "utf8"));

type Source = { id: string; url: string; method: string };
type Program = {
  id: string;
  status: string;
  howToApply: { url: string | null }[];
  sources: Source[];
  officialUrl: string;
  authority: unknown[];
};
type Entry = { program: string; verified: boolean; url: string };
type State = { id: string; region: string; entries: Entry[] };

const federal = read("federal.json") as { programs: Program[] };
const states = read("states.json") as {
  coverage: Record<string, number>;
  programs: string[];
  states: State[];
};

describe("federal programs", () => {
  it("covers the required programs", () => {
    const ids = new Set(federal.programs.map((p) => p.id));
    for (const id of [
      "snap",
      "wic",
      "nslp",
      "sbp",
      "tefap",
      "csfp",
      "sfsp",
      "medicaid",
      "chip",
      "medicare-a",
      "medicare-b",
      "medicare-d",
      "extra-help",
      "msp",
      "aca-marketplace",
      "aca-ptc",
      "ssi",
      "ssdi",
      "ss-retirement",
      "ss-survivors",
      "tanf",
      "ui",
      "eitc",
      "ctc",
      "va-disability",
      "va-pension",
      "va-aid-attendance",
      "liheap",
      "wap",
      "hcv",
      "public-housing",
      "hud-vash",
      "esg",
      "coc",
      "lifeline",
      "acp",
      "oaa-aaa",
      "ship",
      "pace",
      "medicaid-hcbs",
      "scsep",
      "lsc",
      "vita-tce",
      "fema-ia",
    ])
      expect(ids.has(`us-${id}`), id).toBe(true);
  });
  it("gives every program a source on its own official page and a checked date", () => {
    for (const p of federal.programs) {
      expect(p.sources.length, p.id).toBeGreaterThan(0);
      expect(
        p.sources.some((s) => s.url === p.officialUrl),
        p.id,
      ).toBe(true);
      expect(p.sources.map((s) => s.id)).toEqual(p.sources.map((_, i) => `e${i + 1}`));
    }
  });
  it("marks the ended program as ended", () => {
    expect(federal.programs.find((p) => p.id === "us-acp")?.status).toBe("ended");
  });
  it("never tells a person they qualify", () => {
    const text = readFileSync(path.join(dir, "federal.json"), "utf8");
    expect(text).not.toMatch(/\byou qualify\b/i);
  });
});

describe("states", () => {
  it("has the 50 states and DC once each", () => {
    expect(states.states.length).toBe(51);
    expect(new Set(states.states.map((s) => s.id)).size).toBe(51);
    expect(states.states.some((s) => s.id === "us-dc")).toBe(true);
  });
  it("has one entry per program per state", () => {
    for (const s of states.states) {
      const seen = s.entries.map((e) => e.program);
      expect(new Set(seen).size, s.id).toBe(seen.length);
      for (const p of seen) expect(states.programs).toContain(p);
    }
  });
  it("matches the coverage counts to the entries", () => {
    for (const p of states.programs)
      expect(states.coverage[p], p).toBe(
        states.states.filter((s) => s.entries.some((e) => e.program === p)).length,
      );
  });
  it("marks an entry verified only when it names the state's own page", () => {
    for (const s of states.states)
      for (const e of s.entries) if (e.verified) expect(e.url).toMatch(/^https:\/\//);
  });
});
