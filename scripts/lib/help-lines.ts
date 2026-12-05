/**
 * @purpose Extra checks for the help-lines dataset: every phone number, text short code and relay number must be on
 *          the published list for its record, every link must sit on the record's official hosts, only a read-on-the-
 *          owner's-page record may be marked verified, and ids must be unique across files.
 * @why     JSON Schema cannot say "this number was published by this operator". A public crisis-line list must not
 *          carry a private person's number or a wrong number. The list (`help-line-contacts.ts`) is for this dataset
 *          only; the directory dataset keeps its own list. `checkHelpLines` takes plain data so tests can run it.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { publishedHelpContacts } from "./help-line-contacts.ts";

type Channel = { type: string; value: string };
type Common = {
  id: string;
  url: string;
  alsoRead: string[];
  officialHosts: string[];
  checked: string;
  verified: boolean;
  sourceKind: string;
};
export type HelpLine = Common & { channels: Channel[] };
export type HelpEmergency = Common & { numbers: { value: string }[] };
export type HelpCountry = { country: string; emergency: HelpEmergency | null; crisisLines: HelpLine[] };

const webTypes = new Set(["chat", "web"]);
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
const digits = (s: string) => s.replace(/\D/g, "");

/** Every number listed anywhere in the dataset, as digits, plus its last ten digits (a leading 0 or 1 may be dropped). */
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

function checkRecord(
  file: string,
  r: Common,
  values: { type: string; value: string }[],
  lists: Record<string, string[]>,
  errors: string[],
) {
  const err = (m: string) => errors.push(`help-lines/${file}: ${r.id}: ${m}`);
  const allowed = new Set(lists[r.id] ?? []);
  if (!(r.id in lists))
    err("has no entry in the published help-line contact list (scripts/lib/help-line-contacts.ts)");
  for (const [i, h] of r.officialHosts.entries())
    if (r.officialHosts.indexOf(h) !== i) err(`repeated official host ${h}`);
  for (const u of [r.url, ...r.alsoRead])
    if (!onHost(hostOf(u), r.officialHosts)) err(`${u} is not on officialHosts`);
  if (r.verified && !trusted.has(r.sourceKind))
    err(`verified needs a source kind of operator or government, not "${r.sourceKind}"`);
  if (r.checked < "2000-01-01") err("checked is not a date");
  for (const c of values) {
    if (webTypes.has(c.type)) {
      if (!/^https:\/\//.test(c.value)) err(`link must start with https://: ${c.value}`);
      else if (!onHost(hostOf(c.value), r.officialHosts)) err(`link is not on officialHosts: ${c.value}`);
    } else if (/^https:\/\//.test(c.value)) {
      if (!onHost(hostOf(c.value), r.officialHosts)) err(`link is not on officialHosts: ${c.value}`);
    } else if (!allowed.has(c.value)) {
      err(`"${c.value}" is not on the published help-line contact list (scripts/lib/help-line-contacts.ts)`);
    }
  }
}

export function checkHelpLines(
  file: string,
  data: { lines?: HelpLine[]; countries?: HelpCountry[] },
  lists: Record<string, string[]> = publishedHelpContacts,
): string[] {
  const errors: string[] = [];
  for (const l of data.lines ?? []) checkRecord(file, l, l.channels, lists, errors);
  for (const c of data.countries ?? []) {
    if (c.emergency) {
      if (c.emergency.id !== `${c.country}-emergency`)
        errors.push(`help-lines/${file}: ${c.emergency.id}: id must be ${c.country}-emergency`);
      checkRecord(
        file,
        c.emergency,
        c.emergency.numbers.map((n) => ({ type: "phone", value: n.value })),
        lists,
        errors,
      );
    }
    for (const l of c.crisisLines) {
      if (!l.id.startsWith(`${c.country}-`))
        errors.push(`help-lines/${file}: ${l.id}: id must start with ${c.country}-`);
      checkRecord(file, l, l.channels, lists, errors);
    }
  }
  return errors;
}

/** Any phone-looking text in a help-lines file must be a listed number (written either way round). */
export function strayHelpPhones(
  file: string,
  text: string,
  lists: Record<string, string[]> = publishedHelpContacts,
): string[] {
  const listed = listedDigits(lists);
  const errors: string[] = [];
  for (const m of text.matchAll(phoneLike)) {
    const d = digits(m[0]);
    if (!listed.has(d))
      errors.push(
        `help-lines/${file}: phone number ${m[0].trim()} is not on the published help-line contact list`,
      );
  }
  return errors;
}

const readJson = (p: string) => JSON.parse(readFileSync(p, "utf8")) as Record<string, unknown>;

/** Run every help-lines check for a repository checkout. */
export function validateHelpLines(root: string, files: string[]): string[] {
  const dir = path.join(root, "datasets", "help-lines");
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const f of files) {
    const p = path.join(dir, f);
    if (!existsSync(p)) continue;
    const text = readFileSync(p, "utf8");
    errors.push(...strayHelpPhones(f, text));
    let data: { lines?: HelpLine[]; countries?: HelpCountry[] };
    try {
      data = readJson(p) as typeof data;
    } catch {
      continue; // reported by the schema pass
    }
    const ids: string[] = [
      ...(data.lines ?? []).map((l) => l.id),
      ...(data.countries ?? []).flatMap((c) => [
        ...(c.emergency ? [c.emergency.id] : []),
        ...c.crisisLines.map((l) => l.id),
      ]),
    ];
    for (const id of ids) {
      if (seen.has(id)) errors.push(`help-lines/${f}: ${id}: id is used twice in the dataset`);
      seen.add(id);
    }
    errors.push(...checkHelpLines(f, data));
  }
  return errors;
}
