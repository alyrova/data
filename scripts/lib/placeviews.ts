/**
 * @purpose Check the rules that a JSON Schema cannot: two sources or a single-source flag, last-read
 *          dates, who verified a fact, places that exist, and no phone numbers in place views.
 * @why     Place views are only worth trusting if every fact shows where it came from and when it was
 *          last read (decisions 3a, 3b and 3d). The rules run in `pnpm validate`, so a weak fact fails
 *          before it merges. A stale fact is a warning, never a failed build.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

type Source = {
  url: string;
  tier: "official" | "secondary";
  status: "read" | "found";
  read_on: string | null;
};
type Fact = {
  id: string;
  place: string;
  section: string;
  sources: Source[];
  single_source: boolean;
  single_source_reason?: string;
  last_read: string;
  researched_by: { role: string; model_class: string };
  verification: "researched" | "verified" | "disputed";
  verified_by:
    | null
    | { kind: "worker"; role: string; model_class: string; on: string }
    | { kind: "person"; audit: string; on: string };
  conflict_note?: string;
};
type PlaceRow = { id: string; level: string; parent: string | null; country: string };

/** Days after which a fact of each section shows as stale on the site. */
export const staleAfterDays: Record<string, number> = {
  civic: 365,
  services: 365,
  providers: 180,
  chains: 180,
  customs: 365,
  calendar: 400,
  complaints: 270,
};

const levelOrder = ["country", "region", "county", "city", "district", "neighbourhood"];
const phone = /(?:\+\d{1,3}[ .-])?\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/;
const isDate = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** The part of a host that names its owner: `sf.gov` for `sfelections.sf.gov`. Two-part suffixes such as `.gov.uk` count as one. */
const sameOwner: Record<string, string> = { "sfgov.org": "sf.gov" };
export function ownerOf(host: string): string {
  const owner = ownerOf2(host);
  return sameOwner[owner] ?? owner;
}
function ownerOf2(host: string): string {
  const parts = host.split(".");
  const twoPart = /^(co|gov|org|ac|nhs)\.[a-z]{2}$/.test(parts.slice(-2).join("."));
  return parts.slice(twoPart ? -3 : -2).join(".");
}

export function checkFact(f: Fact, now: Date, err: (m: string) => void, warn: (m: string) => void) {
  const at = (m: string) => `${f.id}: ${m}`;
  const read = f.sources.filter((s) => s.status === "read");

  // Dates.
  for (const s of f.sources) {
    if (s.status === "read" && !isDate(s.read_on))
      err(at(`source ${s.url} is "read" but has no read_on date`));
    if (s.status === "found" && s.read_on !== null)
      err(at(`source ${s.url} is "found", so read_on must be null`));
    if (isDate(s.read_on) && Date.parse(s.read_on) > now.getTime())
      err(at(`read_on ${s.read_on} is in the future`));
  }
  if (!isDate(f.last_read)) err(at("last_read is not a date"));
  else {
    if (Date.parse(f.last_read) > now.getTime()) err(at(`last_read ${f.last_read} is in the future`));
    const dates = read
      .map((s) => s.read_on)
      .filter(isDate)
      .sort();
    if (dates.length === 0) err(at("a fact needs at least one source that was read"));
    else if (dates[0] !== f.last_read)
      err(at(`last_read must be the oldest read_on (${dates[0]}), not ${f.last_read}`));
    const limit = staleAfterDays[f.section] ?? 365;
    const age = (now.getTime() - Date.parse(f.last_read)) / 86_400_000;
    if (age > limit) warn(at(`stale: last read ${f.last_read}, more than ${limit} days ago`));
  }

  // Two sources, or the single-source flag.
  const owners = new Set(read.map((s) => ownerOf(hostOf(s.url))));
  const official = read.some((s) => s.tier === "official");
  const twoSourced = owners.size >= 2 && official;
  if (f.single_source) {
    if (!f.single_source_reason?.trim())
      err(at("single_source is true, so single_source_reason is required"));
    if (twoSourced)
      err(at("single_source is true but two independent read sources are listed; set it to false"));
  } else {
    if (f.single_source_reason) err(at("single_source_reason is set but single_source is false"));
    if (owners.size < 2) err(at("needs two read sources from different owners, or single_source: true"));
    else if (!official) err(at("needs one official source, or single_source: true"));
  }
  if (f.sources.some((s) => !hostOf(s.url))) err(at("a source url is not a valid address"));

  // Who checked it.
  if (f.verification === "verified") {
    const v = f.verified_by;
    if (!v) err(at("verification is verified but verified_by is empty"));
    else if (v.kind === "worker") {
      if (v.role !== "operations/research-verifier")
        err(at(`a worker verifier must be operations/research-verifier, not ${v.role}`));
      if (v.model_class === f.researched_by.model_class)
        err(at(`the verifier must use a different model class from the researcher (both ${v.model_class})`));
    }
  } else if (f.verified_by) err(at(`verified_by is set but verification is ${f.verification}`));
  if (f.verification === "disputed" && !f.conflict_note?.trim())
    err(at("a disputed fact needs conflict_note"));
}

export function checkPlaceViews(dir: string, now: Date, err: (m: string) => void, warn: (m: string) => void) {
  const placesPath = path.join(dir, "places.json");
  if (!existsSync(placesPath)) return;
  const places = (JSON.parse(readFileSync(placesPath, "utf8")) as { places?: PlaceRow[] }).places ?? [];
  const byId = new Map(places.map((p) => [p.id, p]));
  for (const p of places) {
    if (p.parent === null) {
      if (p.level !== "country") err(`${p.id}: only a country has no parent`);
      continue;
    }
    const parent = byId.get(p.parent);
    if (!parent) err(`${p.id}: parent ${p.parent} is not a place`);
    else if (levelOrder.indexOf(parent.level) >= levelOrder.indexOf(p.level))
      err(`${p.id}: level ${p.level} cannot sit under ${parent.id} (${parent.level})`);
    else if (!p.id.startsWith(`${p.country}`)) err(`${p.id}: id must start with its country code`);
  }

  const factsDir = path.join(dir, "facts");
  const files = existsSync(factsDir)
    ? readdirSync(factsDir)
        .filter((f) => f.endsWith(".json"))
        .sort()
    : [];
  for (const name of files) {
    const text = readFileSync(path.join(factsDir, name), "utf8");
    if (phone.test(text)) err(`facts/${name}: a phone number is not allowed; link the office's page instead`);
    const facts = (JSON.parse(text) as { facts?: Fact[] }).facts ?? [];
    for (const f of facts) {
      if (!byId.has(f.place)) err(`${f.id}: place ${f.place} is not in places.json`);
      if (!f.id.startsWith(`${f.place}/${f.section}/`)) err(`${f.id}: id must be <place>/<section>/<topic>`);
      checkFact(f, now, err, warn);
    }
  }
}
