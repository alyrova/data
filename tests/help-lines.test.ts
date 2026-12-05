/**
 * @purpose Test the help-lines checks: published numbers, official hosts, the verified rule, id rules, the schema,
 *          and that the help-line list is for this dataset only.
 * @why     These rules keep a private number or a wrong number out of a public crisis-line list. Each test breaks one
 *          thing in a valid record and expects exactly that error.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { checkDirectory, type DirOrg, type Known } from "../scripts/lib/directory.ts";
import { publishedHelpContacts } from "../scripts/lib/help-line-contacts.ts";
import {
  checkHelpLines,
  type HelpLine,
  strayHelpPhones,
  validateHelpLines,
} from "../scripts/lib/help-lines.ts";
import { publishedContacts } from "../scripts/lib/published-contacts.ts";
import { validateRepo } from "../scripts/validate.ts";
import { makeRepo, write } from "./fixture.ts";

const lists = { "us-test": ["1-800-799-7233", "88788", "711"], "us-test-emergency": ["911"] };

const line = (patch: Partial<HelpLine> = {}): HelpLine => ({
  id: "us-test",
  url: "https://www.thehotline.org/about/",
  alsoRead: [],
  officialHosts: ["thehotline.org"],
  checked: "2026-12-05",
  verified: true,
  sourceKind: "operator",
  channels: [
    { type: "phone", value: "1-800-799-7233" },
    { type: "text", value: "88788" },
    { type: "chat", value: "https://www.thehotline.org/" },
  ],
  ...patch,
});
const run = (l: HelpLine) => checkHelpLines("t.json", { lines: [l] }, lists).join("\n");

describe("checkHelpLines", () => {
  it("passes a listed number and a chat link on the operator's own domain", () => {
    expect(run(line())).toBe("");
  });
  it("rejects a phone number that is not on the published list", () => {
    const l = line({ channels: [{ type: "phone", value: "1-800-555-0199" }] });
    expect(run(l)).toMatch(/not on the published help-line contact list/);
  });
  it("rejects a text short code that is not on the published list", () => {
    const l = line({ channels: [{ type: "text", value: "55555" }] });
    expect(run(l)).toMatch(/"55555" is not on the published help-line contact list/);
  });
  it("rejects a record with no entry in the list", () => {
    expect(run(line({ id: "us-other" }))).toMatch(/has no entry in the published help-line contact list/);
  });
  it("rejects a chat link that is off the official hosts", () => {
    const l = line({ channels: [{ type: "chat", value: "https://chat.example.com/x" }] });
    expect(run(l)).toMatch(/link is not on officialHosts/);
  });
  it("rejects a chat link that is not https", () => {
    const l = line({ channels: [{ type: "chat", value: "http://www.thehotline.org/" }] });
    expect(run(l)).toMatch(/must start with https/);
  });
  it("rejects a source page that is off the official hosts", () => {
    expect(run(line({ url: "https://example.com/help" }))).toMatch(/not on officialHosts/);
    expect(run(line({ alsoRead: ["https://example.com/help"] }))).toMatch(/not on officialHosts/);
  });
  it("rejects verified on a secondary or aggregator source", () => {
    expect(run(line({ sourceKind: "secondary" }))).toMatch(/verified needs a source kind/);
    expect(run(line({ sourceKind: "aggregator" }))).toMatch(/verified needs a source kind/);
    expect(run(line({ sourceKind: "secondary", verified: false }))).toBe("");
  });
  it("accepts a government source as verified", () => {
    expect(run(line({ sourceKind: "government" }))).toBe("");
  });
  it("checks emergency numbers and the id rules of a country", () => {
    const emergency = {
      id: "us-emergency",
      url: "https://911.gov/calling-911",
      alsoRead: [],
      officialHosts: ["911.gov"],
      checked: "2026-12-05",
      verified: true,
      sourceKind: "government",
      numbers: [{ value: "911" }],
    };
    const country = { country: "us", emergency, crisisLines: [line()] };
    const l = { "us-emergency": ["911"], "us-test": lists["us-test"] };
    expect(checkHelpLines("g.json", { countries: [country] }, l)).toEqual([]);
    const bad = { ...country, emergency: { ...emergency, numbers: [{ value: "912" }] } };
    expect(checkHelpLines("g.json", { countries: [bad] }, l).join("\n")).toMatch(
      /"912" is not on the published/,
    );
    const wrongId = { ...country, emergency: { ...emergency, id: "gb-emergency" } };
    expect(checkHelpLines("g.json", { countries: [wrongId] }, l).join("\n")).toMatch(
      /id must be us-emergency/,
    );
    const wrongLine = { ...country, crisisLines: [line({ id: "gb-test" })] };
    expect(checkHelpLines("g.json", { countries: [wrongLine] }, l).join("\n")).toMatch(
      /id must start with us-/,
    );
  });
});

describe("strayHelpPhones", () => {
  it("finds a number in free text that is not listed", () => {
    expect(strayHelpPhones("t.json", '{"note":"call 415-555-0134"}', lists)).toHaveLength(1);
    expect(strayHelpPhones("t.json", '{"note":"call +44 20 7946 0958"}', lists)).toHaveLength(1);
  });
  it("accepts a listed number written another way", () => {
    expect(strayHelpPhones("t.json", '{"note":"800.799.7233"}', lists)).toEqual([]);
  });
  it("does not trip on dates or versions", () => {
    expect(strayHelpPhones("t.json", '{"checked":"2026-12-05","version":"2026.12.05-1"}', lists)).toEqual([]);
  });
});

describe("the list is for this dataset only", () => {
  const known: Known = {
    atlas: new Set(),
    regions: new Set(),
    agencies: new Set(),
    places: new Set(["US"]),
    processes: new Set(),
    platforms: new Set(),
    insurers: new Set(),
    companies: new Set(),
  };
  const org = (value: string): DirOrg => ({
    id: "us-irs",
    website: "https://www.irs.gov/",
    officialHosts: ["irs.gov"],
    place: { region: null, placeId: "US" },
    refs: { atlas: [], atlasAgencies: [], processes: [], platforms: [], insurers: [], companies: [] },
    channels: [{ id: "phone", type: "phone", value, evidence: ["e1"] }],
    representation: { evidence: ["e1"] },
    automatedAccess: { termsUrl: null, apiUrl: null, evidence: [] },
    evidence: [{ id: "e1", url: "https://www.irs.gov/help", method: "read", read: "2026-12-05" }],
    status: "read",
    checked: "2026-12-05",
  });
  it("does not let the directory use a help-line number", () => {
    expect(checkDirectory("t.json", [org("+1-800-799-7233")], known).join("\n")).toMatch(
      /not on the published contact list/,
    );
  });
  it("does not let a help line use a directory number", () => {
    const l = line({ id: "us-988-lifeline", channels: [{ type: "phone", value: "+1-800-829-1040" }] });
    expect(checkHelpLines("t.json", { lines: [l] }).join("\n")).toMatch(
      /not on the published help-line contact list/,
    );
  });
  it("keeps the two lists apart: no shared record id", () => {
    const shared = Object.keys(publishedHelpContacts).filter((k) => k in publishedContacts);
    expect(shared).toEqual([]);
  });
});

describe("the real dataset", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const readJson = (f: string) => JSON.parse(readFileSync(path.join(root, "datasets/help-lines", f), "utf8"));

  it("passes every help-lines check", () => {
    expect(validateHelpLines(root, ["us.json", "global.json"])).toEqual([]);
  });
  it("has every US line the brief asks for", () => {
    const ids = new Set(readJson("us.json").lines.map((l: { id: string }) => l.id));
    for (const id of [
      "us-911",
      "us-988-lifeline",
      "us-veterans-crisis-line",
      "us-national-domestic-violence-hotline",
      "us-rainn-sexual-assault-hotline",
      "us-national-human-trafficking-hotline",
      "us-childhelp-national-child-abuse-hotline",
      "us-eldercare-locator",
      "us-aps-napsa-finder",
      "us-samhsa-national-helpline",
      "us-poison-help",
      "us-disaster-distress-helpline",
      "us-211",
      "us-trevor-project",
      "us-trans-lifeline",
      "us-stronghearts-native-helpline",
      "us-national-runaway-safeline",
      "us-crisis-text-line",
      "us-national-maternal-mental-health-hotline",
      "us-fema-helpline",
      "us-ncmec",
      "us-national-parent-youth-helpline",
      "us-social-security",
      "us-medicare-helpline",
    ])
      expect(ids.has(id), id).toBe(true);
  });
  it("covers the countries the Academy covers", () => {
    const have = new Set(readJson("global.json").countries.map((c: { country: string }) => c.country));
    for (const cc of [
      "it",
      "es",
      "fr",
      "ca",
      "mx",
      "nl",
      "pt",
      "ch",
      "sg",
      "hk",
      "au",
      "ae",
      "gb",
      "de",
      "ie",
      "nz",
      "in",
      "jp",
      "br",
    ])
      expect(have.has(cc), cc).toBe(true);
  });
  it("was read on the stated day, and every line says so", () => {
    for (const f of ["us.json", "global.json"]) expect(readJson(f).checked).toBe("2026-12-05");
    for (const l of readJson("us.json").lines) {
      expect(l.checked).toBe("2026-12-05");
      expect(l.method).toBe("read");
    }
  });
  it("leads the README with the safety note", () => {
    const readme = readFileSync(path.join(root, "datasets/help-lines/README.md"), "utf8");
    expect(readme).toContain("In danger now, call your local emergency number");
  });
});

describe("a copy of the dataset in a small repository", () => {
  const made: string[] = [];
  const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  afterEach(() => {
    for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true });
  });
  function copy() {
    const root = makeRepo();
    made.push(root);
    cpSync(path.join(repo, "datasets/help-lines"), path.join(root, "datasets/help-lines"), {
      recursive: true,
    });
    for (const f of ["us-government-works.md", "publishers-link-only.md"])
      cpSync(path.join(repo, "LICENSES", f), path.join(root, "LICENSES", f));
    // a scratch directory so the unused-licence check stays quiet
    mkdtempSync(path.join(tmpdir(), "x-"));
    return root;
  }
  // biome-ignore lint/suspicious/noExplicitAny: these tests edit arbitrary JSON from the dataset
  const edit = (root: string, file: string, fn: (d: Record<string, any>) => void) => {
    const p = path.join(root, "datasets/help-lines", file);
    const d = JSON.parse(readFileSync(p, "utf8"));
    fn(d);
    write(root, `datasets/help-lines/${file}`, d);
  };

  it("passes as copied", () => {
    const root = copy();
    // sources.md hosts table is part of the copy, so it is current
    expect(validateRepo(root).errors).toEqual([]);
  });
  it("fails when a new number is added and not listed", () => {
    const root = copy();
    edit(root, "us.json", (d) => {
      d.lines[0].channels.push({
        type: "phone",
        value: "1-800-555-0123",
        label: null,
        keyword: null,
        note: null,
      });
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/1-800-555-0123/);
  });
  it("fails on a phone number written in a note", () => {
    const root = copy();
    edit(root, "us.json", (d) => {
      d.lines[1].note = "Call 415-555-0134 for help.";
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/415-555-0134/);
  });
  it("fails on an email address", () => {
    const root = copy();
    edit(root, "us.json", (d) => {
      d.lines[1].note = "Write to someone@example.org.";
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/email address is not allowed/);
  });
  it("fails the schema on a text channel that holds a link", () => {
    const root = copy();
    edit(root, "us.json", (d) => {
      d.lines[1].channels[1] = {
        type: "text",
        value: "https://988lifeline.org/",
        label: null,
        keyword: null,
        note: null,
      };
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/fails UsLines/);
  });
  it("fails the schema on verified with a secondary source", () => {
    const root = copy();
    edit(root, "global.json", (d) => {
      d.countries[1].emergency.sourceKind = "secondary";
      d.countries[1].emergency.verified = true;
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/fails GlobalLines/);
  });
  it("fails on a situation outside the list", () => {
    const root = copy();
    edit(root, "us.json", (d) => {
      d.lines[1].situations = ["gossip"];
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/fails UsLines/);
  });
  it("fails on a repeated id across the two files", () => {
    const root = copy();
    edit(root, "us.json", (d) => {
      d.lines[1].id = d.lines[0].id;
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/repeated id in lines|id is used twice/);
  });
});
