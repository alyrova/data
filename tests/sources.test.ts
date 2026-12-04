import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  type CheckRow,
  canonical,
  compareConstitution,
  compareGovernment,
  compareLanguages,
  compareLegalSystem,
  crossCheck,
  divisionCount,
  divisionNames,
  type FactbookEntity,
  factbookFields,
  nameKey,
  plain,
  proposeQids,
  type QidProposal,
  type QueueRow,
  queueRows,
  type SourceMeta,
  type SourceSet,
  sha256,
} from "../scripts/lib/sources.ts";

describe("text helpers", () => {
  it("turns Factbook HTML into plain text", () => {
    expect(plain("<strong>note:</strong>&nbsp;one<br><br>two &amp; three")).toBe("note: one; two & three");
  });
  it("keys names without accents or 'the', and keeps escaped HTML visible", () => {
    expect(nameKey("São Tomé & Príncipe")).toBe(nameKey("Sao Tome and Principe"));
    expect(nameKey("St. Kitts & Nevis")).toBe(nameKey("Saint Kitts and Nevis"));
    expect(nameKey("Antigua &amp; Barbuda")).not.toBe(nameKey("Antigua and Barbuda"));
  });
  it("hashes the same records the same whatever the key order", () => {
    expect(sha256(canonical({ b: 1, a: [2] }))).toBe(sha256(canonical({ a: [2], b: 1 })));
  });
});

describe("reading the Factbook", () => {
  const raw = {
    Government: {
      "Country name": {
        "conventional short form": { text: "Example" },
        "conventional long form": { text: "none" },
      },
      "Government type": { text: "federal parliamentary republic" },
      Capital: { name: { text: "Example City" }, "time difference": { text: "UTC+1" } },
      "Administrative divisions": { text: "2 states and 1 district*; North, South (Sud), Capital*" },
      "Legislative branch - lower chamber": { "chamber name": { text: "House" } },
    },
    Economy: { "Exchange rates": { Currency: { text: "euros (EUR) per US dollar -" } } },
  };
  const f = factbookFields(raw, "Fallback");
  it("picks the fields we import", () => {
    expect(f.name).toBe("Example");
    expect(f.longName).toBe("");
    expect(f.capital).toBe("Example City");
    expect(f.lowerChamber).toBe("chamber name: House");
    expect(f.currencyCode).toBe("EUR");
  });
  it("counts and names first-level divisions", () => {
    expect(divisionCount(f.administrativeDivisions)).toBe(3);
    expect(divisionNames(f.administrativeDivisions)).toEqual(["north", "south", "sud", "capital"]);
    expect(divisionCount("none")).toBeNull();
  });
});

describe("comparisons", () => {
  it("treats a partial legal system as a difference", () => {
    expect(compareLegalSystem("civil law", "civil law system").verdict).toBe("agree");
    expect(compareLegalSystem("civil law", "mixed system of Islamic law and civil law").verdict).toBe(
      "differ",
    );
    expect(compareLegalSystem("", "civil law").verdict).toBe("gap");
  });
  it("compares only what both texts state about the government", () => {
    expect(compareGovernment("A federal republic", "federal presidential republic").verdict).toBe("agree");
    expect(compareGovernment("A republic", "constitutional monarchy").verdict).toBe("differ");
    expect(compareGovernment("A special region", "limited democracy").verdict).toBe("gap");
  });
  it("checks constitution years and languages", () => {
    expect(compareConstitution("Constitution (1978)", "latest approved 1978").verdict).toBe("agree");
    expect(compareConstitution("Constitution (1979)", "latest approved 1978").verdict).toBe("differ");
    expect(compareConstitution("The Basic Law", "adopted 1990").verdict).toBe("gap");
    expect(compareLanguages(["fr", "de"], "French (official), German (official)").verdict).toBe("agree");
    expect(compareLanguages(["zh"], "Cantonese (official) 88%").verdict).toBe("agree");
    expect(compareLanguages(["it"], "French (official)").verdict).toBe("differ");
  });
});

describe("matching and the cross-check", () => {
  const atlas = {
    places: {
      countries: [
        { code: "xa", name: "Exampleland" },
        { code: "xb", name: "Other &amp; Place" },
        { code: "xc", name: "Nowhere" },
      ],
      subdivisions: [
        { code: "XA-N", name: "North", country: "xa" },
        { code: "XA-S", name: "South", country: "xa" },
      ],
    },
    countries: [
      {
        country: "xa",
        name: "Exampleland",
        languages: ["fr"],
        legal: { system: "civil law", government: "A republic", constitution: "Constitution (1958)" },
        regions: [{ code: "XA-N", name: "North" }],
        registries: [{ id: "xa-tax", name: "Example Tax Office" }],
      },
    ],
  };
  const fields = factbookFields({}, "Exampleland");
  const sources: SourceSet = {
    factbook: [
      {
        gec: "ex",
        iso: "xa",
        isoMethod: "test",
        file: "europe/ex.json",
        category: "Countries",
        region: "Europe",
        rawSha256: "",
        fields: {
          ...fields,
          administrativeDivisions: "2 regions; North, South",
          legalSystem: "civil law system",
          governmentType: "parliamentary republic",
          constitution: "latest 1958",
          languages: "French (official)",
        },
      },
      {
        gec: "ob",
        iso: "xb",
        isoMethod: "test",
        file: "",
        category: "",
        region: "",
        rawSha256: "",
        fields: { ...fields, name: "Other and Place" },
      },
    ],
    naturalEarth: {
      countries: [
        { iso: "xa", fips: "ex", qid: "Q1", name: "Exampleland" },
        { iso: "xb", fips: "ob", qid: "Q2", name: "Other and Place" },
      ],
      regions: [{ code: "XA-N", country: "xa", name: "Northern", qid: "Q3", geonamesId: 1, type: "Region" }],
    },
  };
  it("proposes ids, never accepts them, and marks weak and missing matches", () => {
    const p = proposeQids(atlas, sources);
    const by = (id: string) => p.find((x) => x.id === id);
    expect(by("xa")).toMatchObject({ qid: "Q1", confidence: "strong", status: "proposed", inAtlas: true });
    expect(by("xb")).toMatchObject({ qid: "Q2", confidence: "weak" });
    expect(by("xc")).toMatchObject({ qid: null, confidence: "none", status: "unmatched" });
    expect(by("XA-N")).toMatchObject({ qid: "Q3", confidence: "strong" });
    expect(by("XA-S")).toMatchObject({ confidence: "none" });
    expect(by("xa-tax")).toMatchObject({ kind: "authority", confidence: "none" });
    expect(p.every((x) => x.status !== ("accepted" as string))).toBe(true);
  });
  it("finds the escaped name as a high-priority difference and queues it", () => {
    const rows = crossCheck(atlas, sources);
    const name = rows.find((r) => r.place === "xb" && r.field === "name");
    expect(name).toMatchObject({ verdict: "differ", priority: "high" });
    expect(rows.find((r) => r.place === "xa" && r.field === "legalSystem")?.verdict).toBe("agree");
    expect(rows.find((r) => r.place === "xa" && r.field === "subdivisions")?.verdict).toBe("agree");
    const q = queueRows(rows, new Map([["xb", "Other &amp; Place"]]), "2026-11-20");
    expect(q[0]).toMatchObject({
      place: "xb",
      topic: "crosscheck/name",
      status: "disagreement",
      priority: "high",
    });
  });
});

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../datasets/sources");
const json = <T>(name: string): T => JSON.parse(readFileSync(path.join(dir, name), "utf8")) as T;
const lines = <T>(name: string): T[] =>
  readFileSync(path.join(dir, name), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as T);

describe("the stored snapshots", () => {
  const fb = {
    ...json<{ meta: SourceMeta }>("factbook.json"),
    entities: lines<FactbookEntity>("factbook.jsonl"),
  };
  const ne = json<{ meta: SourceMeta; countries: unknown[]; regions: unknown[] }>("natural-earth.json");
  it("carry their source, licence and date, and match their hashes", () => {
    for (const m of [fb.meta, ne.meta]) {
      expect(m.licence).not.toBe("");
      expect(m.licenceUrl).toMatch(/^https:\/\//);
      expect(m.retrievedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(fb.meta.fromMirror).toBe(true);
    expect(sha256(canonical(fb.entities))).toBe(fb.meta.contentSha256);
    expect(sha256(canonical({ countries: ne.countries, regions: ne.regions }))).toBe(ne.meta.contentSha256);
  });
  it("record the Wikidata query and every attempt, and hold no unretrieved values", () => {
    const w = json<{
      meta: { retrievedOn: string };
      query: string;
      attempts: unknown[];
      entities: unknown[];
    }>("wikidata.json");
    expect(w.query).toContain("wdt:P297");
    expect(w.attempts.length).toBeGreaterThan(0);
    if (w.meta.retrievedOn === "never") expect(w.entities).toEqual([]);
  });
  it("hold no escaped HTML in any name, so the escaped-name rows have left the queue (SD-8)", () => {
    const entity = /&(amp|lt|gt|quot|apos|nbsp|#\d+|#x[\da-f]+);/i;
    for (const r of json<{ rows: QueueRow[] }>("queue.json").rows) {
      expect(r.name, r.place).not.toMatch(entity);
      expect(r.note ?? "", r.place).not.toMatch(/escaped HTML/);
    }
    for (const r of json<{ rows: CheckRow[] }>("crosscheck.json").rows)
      expect(String(r.atlas ?? ""), r.place).not.toMatch(entity);
  });
  it("propose ids only, and report and queue every difference", () => {
    const proposals = lines<QidProposal>("qid-proposals.jsonl");
    expect(proposals.every((x) => x.status === "proposed" || x.status === "unmatched")).toBe(true);
    const report = json<{ inputs: { id: string; contentSha256: string | null }[]; rows: CheckRow[] }>(
      "crosscheck.json",
    );
    const differ = report.rows.filter((r) => r.verdict === "differ").length;
    expect(json<{ rows: QueueRow[] }>("queue.json").rows.length).toBe(differ);
    expect(report.inputs.find((i) => i.id === "factbook")?.contentSha256).toBe(fb.meta.contentSha256);
  });
});

describe("the atlas country list in sources-import", () => {
  it("names exactly the country files in datasets/atlas, in the site's order", () => {
    const script = readFileSync(path.join(dir, "../../scripts/build/sources-import.mjs"), "utf8");
    const listed =
      /const atlasCountries = \[([^\]]*)\]/
        .exec(script)?.[1]
        ?.match(/"([a-z]{2})"/g)
        ?.map((s) => s.slice(1, 3)) ?? [];
    const atlas = path.join(dir, "../atlas");
    const files = ["us", "it", "es", "fr", "ca", "mx", "nl", "pt", "ch", "sg", "hk", "au", "ae"];
    expect(listed).toEqual(files);
    for (const c of listed)
      expect(JSON.parse(readFileSync(path.join(atlas, `${c}.json`), "utf8")).country).toBe(c);
  });
});
