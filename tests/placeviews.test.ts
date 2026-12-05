import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { checkFact, ownerOf } from "../scripts/lib/placeviews.ts";
import { validateRepo } from "../scripts/validate.ts";

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const now = new Date("2026-12-10T00:00:00Z");
const src = (
  url: string,
  tier: "official" | "secondary" = "official",
  read_on: string | null = "2026-12-05",
) => ({
  url,
  publisher: "x",
  tier,
  status: read_on ? ("read" as const) : ("found" as const),
  read_on,
});
const base = () => ({
  id: "us-ca-sf/civic/elections",
  place: "us-ca-sf",
  section: "civic",
  sources: [src("https://sf.gov/a"), src("https://example.org/b", "secondary")],
  single_source: false,
  last_read: "2026-12-05",
  researched_by: { role: "operations/place-researcher", model_class: "standard" },
  verification: "researched" as "researched" | "verified" | "disputed",
  verified_by: null as never,
});
const run = (f: object, at = now) => {
  const errors: string[] = [];
  const warnings: string[] = [];
  checkFact(
    { ...base(), ...f } as never,
    at,
    (m) => errors.push(m),
    (m) => warnings.push(m),
  );
  return { errors: errors.join("\n"), warnings: warnings.join("\n") };
};

describe("two sources or the single-source flag", () => {
  it("accepts two read sources from different owners, one official", () => {
    expect(run({}).errors).toBe("");
  });
  it("fails one source without the flag", () => {
    expect(run({ sources: [src("https://sf.gov/a")] }).errors).toMatch(/two read sources/);
  });
  it("fails two pages of one owner without the flag", () => {
    expect(run({ sources: [src("https://sf.gov/a"), src("https://www.sf.gov/b")] }).errors).toMatch(
      /two read sources/,
    );
  });
  it("fails two secondary sources without the flag", () => {
    expect(
      run({ sources: [src("https://a.example/x", "secondary"), src("https://b.example/y", "secondary")] })
        .errors,
    ).toMatch(/one official source/);
  });
  it("does not count a source that was only found", () => {
    expect(
      run({ sources: [src("https://sf.gov/a"), src("https://example.org/b", "secondary", null)] }).errors,
    ).toMatch(/two read sources/);
  });
  it("needs a reason for the flag, and rejects the flag on a two-source fact", () => {
    expect(run({ single_source: true }).errors).toMatch(/single_source_reason is required/);
    expect(run({ single_source: true, single_source_reason: "why" }).errors).toMatch(/set it to false/);
  });
  it("treats sfgov.org and sf.gov as one owner, and gov.uk subdomains as theirs", () => {
    expect(ownerOf("sfelections.sfgov.org")).toBe("sf.gov");
    expect(ownerOf("www.rbkc.gov.uk")).toBe("rbkc.gov.uk");
  });
});

describe("last-read dates", () => {
  it("must equal the oldest read date", () => {
    const f = {
      sources: [
        src("https://sf.gov/a", "official", "2026-12-01"),
        src("https://example.org/b", "secondary", "2026-12-05"),
      ],
    };
    expect(run({ ...f, last_read: "2026-12-05" }).errors).toMatch(/oldest read_on \(2026-12-01\)/);
    expect(run({ ...f, last_read: "2026-12-01" }).errors).toBe("");
  });
  it("fails a date in the future", () => {
    expect(run({}, new Date("2026-12-01T00:00:00Z")).errors).toMatch(/future/);
  });
  it("warns, and does not fail, when a fact is stale", () => {
    const r = run({}, new Date("2028-01-01T00:00:00Z"));
    expect(r.errors).toBe("");
    expect(r.warnings).toMatch(/stale/);
  });
});

describe("verification", () => {
  const worker = (model_class: string, role = "operations/research-verifier") => ({
    verification: "verified" as const,
    verified_by: { kind: "worker", role, model_class, on: "2026-12-06" } as never,
  });
  it("accepts a verifier on a different model class", () => {
    expect(run(worker("deep")).errors).toBe("");
  });
  it("fails a verifier on the same model class", () => {
    expect(run(worker("standard")).errors).toMatch(/different model class/);
  });
  it("fails a verifier that is not the verifier role", () => {
    expect(run(worker("deep", "operations/place-researcher")).errors).toMatch(/research-verifier/);
  });
  it("fails verified with nobody named, and a name without verified", () => {
    expect(run({ verification: "verified" }).errors).toMatch(/verified_by is empty/);
    expect(run({ verified_by: { kind: "person", audit: "a1", on: "2026-12-06" } }).errors).toMatch(
      /verified_by is set/,
    );
  });
  it("needs a note on a disputed fact", () => {
    expect(run({ verification: "disputed" }).errors).toMatch(/conflict_note/);
  });
});

describe("the dataset", () => {
  const made: string[] = [];
  afterEach(() => {
    for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true });
  });
  const copy = () => {
    const root = mkdtempSync(path.join(tmpdir(), "alyrova-pv-"));
    made.push(root);
    cpSync(path.join(repo, "datasets/placeviews"), path.join(root, "datasets/placeviews"), {
      recursive: true,
    });
    cpSync(path.join(repo, "LICENSES"), path.join(root, "LICENSES"), { recursive: true });
    cpSync(path.join(repo, "LICENSE"), path.join(root, "LICENSE"));
    return root;
  };
  const errorsOf = (root: string) =>
    validateRepo(root, { now })
      .errors.filter((e) => !/LICENSES\/.* is not used/.test(e))
      .join("\n");
  it("passes as shipped", () => {
    expect(errorsOf(copy())).toBe("");
  });
  it("fails a phone number", () => {
    const root = copy();
    const f = path.join(root, "datasets/placeviews/facts/us.json");
    writeFileSync(f, readFileSync(f, "utf8").replace("Private firms", "Call 415-555-0100. Private firms"));
    expect(errorsOf(root)).toMatch(/phone number/);
  });
  it("fails a fact whose place is not in the tree", () => {
    const root = copy();
    const f = path.join(root, "datasets/placeviews/facts/us.json");
    writeFileSync(f, readFileSync(f, "utf8").replace('"place": "us",', '"place": "us-zz",'));
    expect(errorsOf(root)).toMatch(/not in places\.json/);
  });
  it("fails OpenStreetMap data outside an .odbl.json file", () => {
    const root = copy();
    const f = path.join(root, "datasets/placeviews/schema.json");
    writeFileSync(
      f,
      readFileSync(f, "utf8").replace(
        '"path": "audits.json"',
        '"licence": "ODbL-1.0", "path": "audits.json"',
      ),
    );
    expect(errorsOf(root)).toMatch(/must end in \.odbl\.json/);
  });
});
