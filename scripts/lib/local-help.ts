/**
 * @purpose Extra checks for the local-help dataset: the 67 Florida counties are all there, every link between a county
 *          and an organisation points at a real record with the right role, every phone number is on the published list
 *          for its record, every source page sits where its kind says it should, and only an organisation read on its own
 *          page or a government page may be marked verified.
 * @why     JSON Schema cannot say "this id exists" or "this number was published by this organisation". A public list of
 *          local help must not send a person to a wrong record or carry a private number. The list
 *          (`local-help-contacts.ts`) is for this dataset only. `checkLocalHelp` takes plain data so tests can run it.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { publishedLocalHelpContacts } from "./local-help-contacts.ts";

type Source = { url: string; kind: string; read: string };
export type LocalOrg = {
  id: string;
  roles: string[];
  url: string | null;
  officialHosts: string[];
  phones: { value: string }[];
  source: Source;
  coverageSource: Source | null;
  checked: string;
  verified: boolean;
};
export type LocalCounty = { id: string; name: string; fips: string } & Record<string, unknown>;
export type StateHelp = {
  state: string;
  statewide: Record<string, string>;
  organizations: LocalOrg[];
  counties: LocalCounty[];
};

/** County field on a county record, and the role an organisation needs to be linked from it. */
export const countyFields: Record<string, string> = {
  aaa: "aaa",
  adrc: "adrc",
  foodBank: "food-bank",
  legalAid: "legal-aid",
  twoOneOne: "two-one-one",
  dvCenter: "dv-center",
  coc: "coc",
  emergencyManagement: "emergency-management",
  redCross: "red-cross",
};
/** Statewide link, and the role it needs. */
export const statewideFields: Record<string, string> = {
  elderHelpline: "elder-helpline",
  access: "access",
  dvHotline: "dv-hotline",
};

/** The 67 Florida counties with their FIPS codes. */
export const floridaCounties: [string, string][] = [
  ["Alachua", "12001"],
  ["Baker", "12003"],
  ["Bay", "12005"],
  ["Bradford", "12007"],
  ["Brevard", "12009"],
  ["Broward", "12011"],
  ["Calhoun", "12013"],
  ["Charlotte", "12015"],
  ["Citrus", "12017"],
  ["Clay", "12019"],
  ["Collier", "12021"],
  ["Columbia", "12023"],
  ["DeSoto", "12027"],
  ["Dixie", "12029"],
  ["Duval", "12031"],
  ["Escambia", "12033"],
  ["Flagler", "12035"],
  ["Franklin", "12037"],
  ["Gadsden", "12039"],
  ["Gilchrist", "12041"],
  ["Glades", "12043"],
  ["Gulf", "12045"],
  ["Hamilton", "12047"],
  ["Hardee", "12049"],
  ["Hendry", "12051"],
  ["Hernando", "12053"],
  ["Highlands", "12055"],
  ["Hillsborough", "12057"],
  ["Holmes", "12059"],
  ["Indian River", "12061"],
  ["Jackson", "12063"],
  ["Jefferson", "12065"],
  ["Lafayette", "12067"],
  ["Lake", "12069"],
  ["Lee", "12071"],
  ["Leon", "12073"],
  ["Levy", "12075"],
  ["Liberty", "12077"],
  ["Madison", "12079"],
  ["Manatee", "12081"],
  ["Marion", "12083"],
  ["Martin", "12085"],
  ["Miami-Dade", "12086"],
  ["Monroe", "12087"],
  ["Nassau", "12089"],
  ["Okaloosa", "12091"],
  ["Okeechobee", "12093"],
  ["Orange", "12095"],
  ["Osceola", "12097"],
  ["Palm Beach", "12099"],
  ["Pasco", "12101"],
  ["Pinellas", "12103"],
  ["Polk", "12105"],
  ["Putnam", "12107"],
  ["St. Johns", "12109"],
  ["St. Lucie", "12111"],
  ["Santa Rosa", "12113"],
  ["Sarasota", "12115"],
  ["Seminole", "12117"],
  ["Sumter", "12119"],
  ["Suwannee", "12121"],
  ["Taylor", "12123"],
  ["Union", "12125"],
  ["Volusia", "12127"],
  ["Wakulla", "12129"],
  ["Walton", "12131"],
  ["Washington", "12133"],
];

/** State agency sites that are not on a .gov domain. A source of kind "government" sits on a .gov host or on one of these. */
export const stateGovHosts = ["elderaffairs.org", "myflfamilies.com", "floridadisaster.org"];

const trusted = new Set(["operator", "government"]);
/** A US-style number, or a number that starts with a plus sign, written anywhere in free text. */
const phoneLike = /(?:\+?1[-. ])?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b|\+\d{1,3}[ -]?\d[\d -]{6,}\d/g;

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.toLowerCase();
  } catch {
    return "";
  }
};
const onHost = (host: string, owned: string[]) => owned.some((h) => host === h || host.endsWith(`.${h}`));
const isGov = (host: string) => host.endsWith(".gov") || onHost(host, stateGovHosts);
const digits = (s: string) => s.replace(/\D/g, "");

const listedDigits = (lists: Record<string, string[]>) => {
  const out = new Set<string>();
  for (const v of Object.values(lists).flat()) {
    const d = digits(v);
    if (d.length < 7) continue;
    out.add(d);
    out.add(d.slice(-10));
  }
  return out;
};

function checkSource(err: (m: string) => void, label: string, s: Source, officialHosts: string[]) {
  if (!/^https:\/\//.test(s.url)) err(`${label} link must start with https://: ${s.url}`);
  const host = hostOf(s.url);
  if (s.kind === "operator" && !onHost(host, officialHosts))
    err(`${label} is of kind operator but ${s.url} is not on officialHosts`);
  if (s.kind === "government" && !isGov(host))
    err(`${label} is of kind government but ${s.url} is not on a .gov host or a listed state agency host`);
  if (s.read < "2000-01-01") err(`${label} read is not a date`);
}

export function checkLocalHelp(
  file: string,
  data: StateHelp,
  lists: Record<string, string[]> = publishedLocalHelpContacts,
): string[] {
  const errors: string[] = [];
  const top = (m: string) => errors.push(`local-help/${file}: ${m}`);
  const orgs = new Map<string, LocalOrg>();
  for (const o of data.organizations) {
    if (orgs.has(o.id)) top(`${o.id}: id is used twice`);
    orgs.set(o.id, o);
  }

  // The 67 counties, once each.
  const want = new Map(floridaCounties.map(([n, f]) => [f, n]));
  const got = new Set<string>();
  for (const c of data.counties) {
    if (!want.has(c.fips)) top(`${c.id}: ${c.fips} is not a Florida county code`);
    else if (want.get(c.fips) !== c.name)
      top(`${c.id}: code ${c.fips} is ${want.get(c.fips)}, not ${c.name}`);
    if (got.has(c.fips)) top(`${c.id}: county code ${c.fips} is used twice`);
    got.add(c.fips);
  }
  for (const [f, n] of want) if (!got.has(f)) top(`county ${n} (${f}) is missing`);

  // Links from counties and from the state.
  const linked = new Set<string>();
  const link = (from: string, id: string, role: string) => {
    const o = orgs.get(id);
    if (!o) return top(`${from}: ${id} is not an organisation in the file`);
    linked.add(id);
    if (!o.roles.includes(role)) top(`${from}: ${id} has no role ${role}`);
  };
  for (const c of data.counties)
    for (const [field, role] of Object.entries(countyFields))
      for (const id of (c[field] as string[] | undefined) ?? []) link(`${c.id}.${field}`, id, role);
  for (const [field, role] of Object.entries(statewideFields)) {
    const id = data.statewide[field];
    if (id) link(`statewide.${field}`, id, role);
  }

  for (const o of data.organizations) {
    const err = (m: string) => top(`${o.id}: ${m}`);
    if (!o.id.startsWith(`${data.state}-`)) err(`id must start with ${data.state}-`);
    if (!(o.id in lists))
      err("has no entry in the published local-help contact list (scripts/lib/local-help-contacts.ts)");
    const allowed = new Set(lists[o.id] ?? []);
    for (const p of o.phones)
      if (!allowed.has(p.value))
        err(
          `"${p.value}" is not on the published local-help contact list (scripts/lib/local-help-contacts.ts)`,
        );
    for (const [i, h] of o.officialHosts.entries())
      if (o.officialHosts.indexOf(h) !== i) err(`repeated official host ${h}`);
    if (o.url && !onHost(hostOf(o.url), o.officialHosts)) err(`${o.url} is not on officialHosts`);
    if (o.checked < "2000-01-01") err("checked is not a date");
    checkSource(err, "source", o.source, o.officialHosts);
    if (o.coverageSource) checkSource(err, "coverageSource", o.coverageSource, o.officialHosts);
    if (linked.has(o.id) && !o.coverageSource && !Object.values(data.statewide).includes(o.id))
      err("is linked from a county and needs a coverageSource");
    if (o.verified && !trusted.has(o.source.kind))
      err(`verified needs a source kind of operator or government, not "${o.source.kind}"`);
    if (o.verified && o.coverageSource && !trusted.has(o.coverageSource.kind))
      err(`verified needs a coverage source kind of operator or government, not "${o.coverageSource.kind}"`);
  }
  return errors;
}

/** Any phone-looking text in a local-help file must be a listed number (written either way round). */
export function strayLocalPhones(
  file: string,
  text: string,
  lists: Record<string, string[]> = publishedLocalHelpContacts,
): string[] {
  const listed = listedDigits(lists);
  const errors: string[] = [];
  for (const m of text.matchAll(phoneLike)) {
    if (!listed.has(digits(m[0])))
      errors.push(
        `local-help/${file}: phone number ${m[0].trim()} is not on the published local-help contact list`,
      );
  }
  return errors;
}

/** Run every local-help check for a repository checkout. */
export function validateLocalHelp(root: string, files: string[]): string[] {
  const dir = path.join(root, "datasets", "local-help");
  const errors: string[] = [];
  for (const f of files) {
    const p = path.join(dir, f);
    if (!existsSync(p)) continue;
    const text = readFileSync(p, "utf8");
    errors.push(...strayLocalPhones(f, text));
    let data: StateHelp;
    try {
      data = JSON.parse(text) as StateHelp;
    } catch {
      continue; // reported by the schema pass
    }
    errors.push(...checkLocalHelp(f, data));
  }
  return errors;
}
