/**
 * @purpose Test the directory checks: published contacts, official hosts, evidence ids and cross-references.
 * @why     These rules keep personal data out of a public contact list. Each test breaks one thing in a valid
 *          organisation and expects exactly that error.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  checkDirectory,
  type DirOrg,
  type Known,
  strayPhones,
  validateDirectory,
} from "../scripts/lib/directory.ts";
import { validateRepo } from "../scripts/validate.ts";

const known: Known = {
  atlas: new Set(["us-irs"]),
  regions: new Set(["US-CA"]),
  agencies: new Set(["US-CA/driving"]),
  places: new Set(["US", "US-CA"]),
  processes: new Set(["us-irs.tin-matching"]),
  platforms: new Set(),
  insurers: new Set(),
  companies: new Set(),
};

const org = (patch: Partial<DirOrg> = {}): DirOrg => ({
  id: "us-irs",
  website: "https://www.irs.gov/",
  officialHosts: ["irs.gov"],
  place: { region: null, placeId: "US" },
  refs: {
    atlas: ["us-irs"],
    atlasAgencies: [],
    processes: ["us-irs.tin-matching"],
    platforms: [],
    insurers: [],
    companies: [],
  },
  channels: [{ id: "phone-individuals", type: "phone", value: "+1-800-829-1040", evidence: ["e1"] }],
  representation: { evidence: ["e1"] },
  automatedAccess: { termsUrl: null, apiUrl: null, evidence: [] },
  evidence: [
    { id: "e1", url: "https://www.irs.gov/help/let-us-help-you", method: "read", read: "2026-12-05" },
  ],
  status: "read",
  checked: "2026-12-05",
  ...patch,
});

describe("checkDirectory", () => {
  it("passes a listed contact on the organisation's own domain", () => {
    expect(checkDirectory("t.json", [org()], known)).toEqual([]);
  });
  it("rejects a phone number that is not on the published list", () => {
    const o = org({ channels: [{ id: "p", type: "phone", value: "+1-800-555-0199", evidence: ["e1"] }] });
    expect(checkDirectory("t.json", [o], known).join("\n")).toMatch(/not on the published contact list/);
  });
  it("rejects a link that is off the official hosts", () => {
    const o = org({
      channels: [{ id: "w", type: "web-form", value: "https://example.com/form", evidence: ["e1"] }],
    });
    expect(checkDirectory("t.json", [o], known).join("\n")).toMatch(/not on officialHosts/);
  });
  it("rejects evidence from another domain", () => {
    const o = org({
      evidence: [{ id: "e1", url: "https://example.com/", method: "read", read: "2026-12-05" }],
    });
    expect(checkDirectory("t.json", [o], known).join("\n")).toMatch(
      /evidence e1 link is not on officialHosts/,
    );
  });
  it("rejects a channel that names evidence the organisation does not list", () => {
    const o = org({
      channels: [{ id: "phone-individuals", type: "phone", value: "+1-800-829-1040", evidence: ["e9"] }],
    });
    expect(checkDirectory("t.json", [o], known).join("\n")).toMatch(/evidence "e9"/);
  });
  it("rejects a read row with no read evidence", () => {
    const o = org({
      evidence: [{ id: "e1", url: "https://www.irs.gov/", method: "found", read: "2026-12-05" }],
    });
    expect(checkDirectory("t.json", [o], known).join("\n")).toMatch(/needs at least one evidence item/);
  });
  it("rejects evidence read after the checked date", () => {
    const o = org({ checked: "2026-12-01" });
    expect(checkDirectory("t.json", [o], known).join("\n")).toMatch(/read after/);
  });
  it("rejects an unknown atlas id, process id and place id", () => {
    const o = org({
      place: { region: "US-ZZ", placeId: "US-ZZ" },
      refs: {
        atlas: ["nope"],
        atlasAgencies: [],
        processes: ["nope.x"],
        platforms: [],
        insurers: [],
        companies: [],
      },
    });
    const text = checkDirectory("t.json", [o], known).join("\n");
    expect(text).toMatch(/unknown atlas id nope/);
    expect(text).toMatch(/unknown process id nope.x/);
    expect(text).toMatch(/unknown place id US-ZZ/);
  });
  it("rejects an email channel", () => {
    const o = org({ channels: [{ id: "e", type: "email", value: "help@irs.gov", evidence: ["e1"] }] });
    expect(checkDirectory("t.json", [o], known).join("\n")).toMatch(/email channels are not allowed/);
  });
  it("rejects a repeated channel id", () => {
    const c = { id: "phone-individuals", type: "phone", value: "+1-800-829-1040", evidence: ["e1"] };
    expect(checkDirectory("t.json", [org({ channels: [c, c] })], known).join("\n")).toMatch(
      /repeated channel id/,
    );
  });
});

describe("strayPhones", () => {
  it("finds a number in free text that is not listed", () => {
    expect(strayPhones("t.json", '{"note":"call 415-555-0134 for help"}')).toHaveLength(1);
  });
  it("accepts a listed number written another way", () => {
    expect(strayPhones("t.json", '{"note":"800-829-1040"}')).toEqual([]);
  });
});

describe("the real directory", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  it("passes every directory check", () => {
    expect(validateDirectory(root, ["federal.json", "states-dmv.json", "companies.json"])).toEqual([]);
  });
  it("keeps one id per organisation across files, with a place and a channel", () => {
    const report = validateRepo(root);
    expect(report.errors).toEqual([]);
  });
});
