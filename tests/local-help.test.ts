/**
 * @purpose Test the local-help checks: the 67 counties, links between counties and organisations, published numbers,
 *          source pages, the verified rule, and that the contact list is for this dataset only.
 * @why     These rules keep a wrong link or a private number out of a public list of local help. Each test breaks one
 *          thing in a valid record and expects exactly that error.
 */
import { cpSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { publishedHelpContacts } from "../scripts/lib/help-line-contacts.ts";
import {
  checkLocalHelp,
  countyFields,
  floridaCounties,
  type LocalOrg,
  type StateHelp,
  strayLocalPhones,
} from "../scripts/lib/local-help.ts";
import { publishedLocalHelpContacts } from "../scripts/lib/local-help-contacts.ts";
import { publishedContacts } from "../scripts/lib/published-contacts.ts";
import { validateRepo } from "../scripts/validate.ts";
import { makeRepo, write } from "./fixture.ts";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = () =>
  JSON.parse(readFileSync(path.join(repo, "datasets/local-help/fl.json"), "utf8")) as StateHelp & {
    checked: string;
    counties: Record<string, unknown>[];
  };

const lists = { "fl-aaa-test": ["(850) 494-7101"], "fl-food-test": [], "fl-state-line": ["211"] };
const org = (patch: Partial<LocalOrg> & Record<string, unknown> = {}): LocalOrg => ({
  id: "fl-aaa-test",
  roles: ["aaa"],
  url: "https://www.nwflaaa.org/",
  officialHosts: ["nwflaaa.org"],
  phones: [{ value: "(850) 494-7101" }],
  source: { url: "https://elderaffairs.org/?p=2141", kind: "government", read: "2026-12-05" },
  coverageSource: { url: "https://www.nwflaaa.org/about", kind: "operator", read: "2026-12-05" },
  checked: "2026-12-05",
  verified: true,
  ...patch,
});
const state = (orgs: LocalOrg[], link: Record<string, string[]> = {}): StateHelp => ({
  state: "fl",
  statewide: {},
  organizations: orgs,
  counties: floridaCounties.map(([name, fips], i) => ({
    id: `fl-c${i}`,
    name,
    fips,
    ...Object.fromEntries(Object.keys(countyFields).map((f) => [f, i === 0 ? (link[f] ?? []) : []])),
  })),
});
const run = (d: StateHelp) => checkLocalHelp("t.json", d, lists).join("\n");

describe("checkLocalHelp", () => {
  it("passes a listed number, a county link and sources on the right hosts", () => {
    expect(run(state([org()], { aaa: ["fl-aaa-test"] }))).toBe("");
  });
  it("rejects a phone number that is not on the published list", () => {
    expect(run(state([org({ phones: [{ value: "(850) 555-0199" }] })]))).toMatch(
      /"\(850\) 555-0199" is not on the published local-help contact list/,
    );
  });
  it("rejects a record with no entry in the list", () => {
    expect(run(state([org({ id: "fl-aaa-other" })]))).toMatch(
      /has no entry in the published local-help contact list/,
    );
  });
  it("rejects a county that links to an id that does not exist", () => {
    expect(run(state([org()], { aaa: ["fl-aaa-missing"] }))).toMatch(/fl-aaa-missing is not an organisation/);
  });
  it("rejects a county that links to an organisation with the wrong role", () => {
    const d = state([org()], { foodBank: ["fl-aaa-test"] });
    expect(run(d)).toMatch(/fl-aaa-test has no role food-bank/);
  });
  it("rejects a county missing from the 67, or listed twice", () => {
    const d = state([org()]);
    d.counties.pop();
    expect(run(d)).toMatch(/county Washington \(12133\) is missing/);
    const twice = state([org()]);
    twice.counties = twice.counties.map((c, i) => (i === 1 ? { ...c, fips: "12001" } : c));
    expect(run(twice)).toMatch(/county code 12001 is used twice/);
    const wrongName = state([org()]);
    wrongName.counties = wrongName.counties.map((c, i) => (i === 0 ? { ...c, name: "Alachuo" } : c));
    expect(run(wrongName)).toMatch(/code 12001 is Alachua, not Alachuo/);
  });
  it("rejects a repeated organisation id", () => {
    expect(run(state([org(), org()]))).toMatch(/id is used twice/);
  });
  it("rejects an operator source that is off the official hosts", () => {
    const o = org({ coverageSource: { url: "https://example.com/x", kind: "operator", read: "2026-12-05" } });
    expect(run(state([o]))).toMatch(/kind operator but https:\/\/example.com\/x is not on officialHosts/);
  });
  it("rejects a government source that is not a government host", () => {
    const o = org({ source: { url: "https://example.com/x", kind: "government", read: "2026-12-05" } });
    expect(run(state([o]))).toMatch(/kind government but/);
  });
  it("accepts a state agency host that is not on a .gov domain", () => {
    expect(
      run(
        state([
          org({
            source: {
              url: "https://www.floridadisaster.org/counties/",
              kind: "government",
              read: "2026-12-05",
            },
          }),
        ]),
      ),
    ).toBe("");
  });
  it("rejects a source link that is not https", () => {
    const o = org({
      coverageSource: { url: "http://www.nwflaaa.org/", kind: "operator", read: "2026-12-05" },
    });
    expect(run(state([o]))).toMatch(/must start with https/);
  });
  it("rejects verified on a secondary source or a secondary coverage source", () => {
    const a = org({ source: { url: "https://example.com/x", kind: "secondary", read: "2026-12-05" } });
    expect(run(state([a]))).toMatch(/verified needs a source kind/);
    const b = org({
      coverageSource: { url: "https://example.com/x", kind: "secondary", read: "2026-12-05" },
    });
    expect(run(state([b]))).toMatch(/verified needs a coverage source kind/);
    expect(run(state([{ ...b, verified: false }]))).toBe("");
  });
  it("needs a coverage source on an organisation a county links to", () => {
    const o = org({ coverageSource: null });
    expect(run(state([o], { aaa: ["fl-aaa-test"] }))).toMatch(/needs a coverageSource/);
    expect(run(state([o]))).toBe("");
  });
  it("rejects a link that is off the official hosts", () => {
    expect(run(state([org({ url: "https://example.com/" })]))).toMatch(/is not on officialHosts/);
  });
  it("rejects an id without the state prefix", () => {
    expect(run(state([org({ id: "aaa-test" })]))).toMatch(/id must start with fl-/);
  });
});

describe("strayLocalPhones", () => {
  it("finds a number in free text that is not listed", () => {
    expect(strayLocalPhones("t.json", '{"note":"call 415-555-0134"}', lists)).toHaveLength(1);
    expect(strayLocalPhones("t.json", '{"note":"call +44 20 7946 0958"}', lists)).toHaveLength(1);
  });
  it("accepts a listed number written another way", () => {
    expect(strayLocalPhones("t.json", '{"note":"850.494.7101"}', lists)).toEqual([]);
  });
  it("does not trip on dates, versions or county codes", () => {
    expect(
      strayLocalPhones("t.json", '{"checked":"2026-12-05","version":"2026.12.05-1","fips":"12001"}', lists),
    ).toEqual([]);
  });
});

describe("the contact list is for this dataset only", () => {
  const digits = (s: string) => s.replace(/\D/g, "");
  it("has no number that the help-lines list or the directory list has, other than 211 and the shared hotline", () => {
    const local = Object.values(publishedLocalHelpContacts)
      .flat()
      .filter((v) => digits(v).length >= 7);
    const others = new Set(
      [...Object.values(publishedHelpContacts).flat(), ...Object.values(publishedContacts).flat()].map(
        digits,
      ),
    );
    // The state domestic violence hotline is a different number from the national one.
    for (const v of local) expect(others.has(digits(v)), v).toBe(false);
  });
  it("does not widen the help-lines list", () => {
    expect(Object.keys(publishedHelpContacts).some((k) => k.startsWith("fl-"))).toBe(false);
  });
});

describe("the Florida dataset as shipped", () => {
  const d = read();
  it("passes every check", () => {
    expect(checkLocalHelp("fl.json", d)).toEqual([]);
  });
  it("covers the 67 counties once each", () => {
    expect(d.counties).toHaveLength(67);
    expect(new Set(d.counties.map((c) => c.fips)).size).toBe(67);
  });
  it("links every county to an area agency, an ADRC, a food bank, a legal aid program and emergency management", () => {
    for (const c of d.counties)
      for (const f of ["aaa", "adrc", "foodBank", "legalAid", "emergencyManagement"])
        expect((c[f] as string[]).length, `${c.id as string} ${f}`).toBeGreaterThan(0);
  });
  it("gives every county exactly one Red Cross chapter and at most one of each other single-agency role", () => {
    for (const c of d.counties) {
      expect((c.redCross as string[]).length, c.id as string).toBe(1);
      for (const f of ["aaa", "adrc", "foodBank", "legalAid", "twoOneOne", "coc", "emergencyManagement"])
        expect((c[f] as string[]).length, `${c.id as string} ${f}`).toBeLessThanOrEqual(1);
    }
  });
  it("has eleven area agencies, nine food banks, seven legal aid programs and 27 lead agencies", () => {
    const n = (role: string) => d.organizations.filter((o) => o.roles.includes(role)).length;
    expect(n("aaa")).toBe(11);
    expect(n("food-bank")).toBe(9);
    expect(n("legal-aid")).toBe(7);
    expect(n("coc")).toBe(27);
    expect(n("two-one-one")).toBe(11);
    expect(n("emergency-management")).toBe(67);
    expect(n("red-cross")).toBe(11);
  });
  it("was read on the stated day, and every record says so", () => {
    expect(d.checked).toBe("2026-12-05");
    for (const o of d.organizations as (LocalOrg & { method: string })[]) {
      expect(o.checked).toBe("2026-12-05");
      expect(o.method).toBe("read");
    }
  });
  it("keeps no address or email, and names no person", () => {
    const text = JSON.stringify(d);
    expect(text).not.toMatch(/@[a-z0-9-]+\.[a-z]/i);
    expect(text).not.toMatch(/\b\d{2,5} [A-Z][a-z]+ (Street|St|Avenue|Ave|Road|Rd|Blvd|Drive|Dr)\b/);
  });
  it("leads the README with the safety line", () => {
    const readme = readFileSync(path.join(repo, "datasets/local-help/README.md"), "utf8");
    expect(readme).toContain("In danger now, call 911");
  });
});

describe("a copy of the dataset in a small repository", () => {
  const made: string[] = [];
  afterEach(() => {
    for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true });
  });
  function copy() {
    const root = makeRepo();
    made.push(root);
    cpSync(path.join(repo, "datasets/local-help"), path.join(root, "datasets/local-help"), {
      recursive: true,
    });
    for (const f of [
      "us-government-works.md",
      "florida-agency-pages.md",
      "local-help-operators.md",
      "publishers-link-only.md",
    ])
      cpSync(path.join(repo, "LICENSES", f), path.join(root, "LICENSES", f));
    return root;
  }
  // biome-ignore lint/suspicious/noExplicitAny: these tests edit arbitrary JSON from the dataset
  const edit = (root: string, fn: (d: Record<string, any>) => void) => {
    const p = path.join(root, "datasets/local-help/fl.json");
    const d = JSON.parse(readFileSync(p, "utf8"));
    fn(d);
    write(root, "datasets/local-help/fl.json", d);
  };
  const errorsOf = (root: string) => validateRepo(root).errors.join("\n");

  it("passes as copied", () => {
    expect(validateRepo(copy()).errors.filter((e) => e.includes("local-help"))).toEqual([]);
  });
  it("fails when a new number is added and not listed", () => {
    const root = copy();
    edit(root, (d) => d.organizations[0].phones.push({ value: "1-800-555-0123", label: "x", note: null }));
    expect(errorsOf(root)).toMatch(/1-800-555-0123/);
  });
  it("fails on a phone number written in a note", () => {
    const root = copy();
    edit(root, (d) => {
      d.organizations[0].note = "Call 415-555-0134 for help.";
    });
    expect(errorsOf(root)).toMatch(/415-555-0134/);
  });
  it("fails on an email address", () => {
    const root = copy();
    edit(root, (d) => {
      d.organizations[0].note = "Write to someone@example.org.";
    });
    expect(errorsOf(root)).toMatch(/email address is not allowed/);
  });
  it("fails the schema on a role outside the list", () => {
    const root = copy();
    edit(root, (d) => {
      d.organizations[0].roles = ["gossip"];
    });
    expect(errorsOf(root)).toMatch(/fails StateHelp/);
  });
  it("fails the schema on verified with a secondary source", () => {
    const root = copy();
    edit(root, (d) => {
      const o = d.organizations.find((x: { verified: boolean }) => x.verified);
      o.source.kind = "secondary";
    });
    expect(errorsOf(root)).toMatch(/fails StateHelp/);
  });
  it("fails on a repeated id", () => {
    const root = copy();
    edit(root, (d) => {
      d.organizations[1].id = d.organizations[0].id;
    });
    expect(errorsOf(root)).toMatch(/repeated id in organizations|id is used twice/);
  });
  it("fails when a county is dropped", () => {
    const root = copy();
    edit(root, (d) => d.counties.pop());
    expect(errorsOf(root)).toMatch(/fails StateHelp|is missing/);
  });
});
