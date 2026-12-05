/**
 * @purpose Extra checks for the directory dataset: contacts must be on the published list, every link must sit on
 *          the organisation's own domains, every evidence id must exist, and every cross-reference must resolve.
 * @why     JSON Schema cannot say "this phone number was published by this owner" or "this id exists in the atlas".
 *          These rules are what keeps a public contact directory free of personal data and of dead references.
 *          `checkDirectory` takes plain data so tests can run it on small cases.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { publishedContacts } from "./published-contacts.ts";

type Evidence = { id: string; url: string; method: string; read: string };
type Channel = { id: string; type: string; value: string; evidence: string[] };
export type DirOrg = {
  id: string;
  website: string;
  officialHosts: string[];
  place: { region: string | null; placeId: string };
  refs: {
    atlas: string[];
    atlasAgencies: { region: string; role: string }[];
    processes: string[];
    platforms: string[];
    insurers: string[];
    companies: string[];
  };
  channels: Channel[];
  representation: { evidence: string[] };
  automatedAccess: { termsUrl: string | null; apiUrl: string | null; evidence: string[] };
  evidence: Evidence[];
  status: string;
  checked: string;
};
export type Known = {
  atlas: Set<string>;
  regions: Set<string>;
  agencies: Set<string>;
  places: Set<string>;
  processes: Set<string>;
  platforms: Set<string>;
  insurers: Set<string>;
  companies: Set<string>;
};

const phoneLike = /(?:\+?1[-. ])?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g;
const contactTypes = new Set(["phone", "tty", "fax", "postal"]);
const webTypes = new Set(["web-form", "portal", "api", "chat", "in-person"]);

const hostOf = (u: string) => {
  try {
    return new URL(u).hostname.toLowerCase();
  } catch {
    return "";
  }
};
const onHost = (host: string, owned: string[]) => owned.some((h) => host === h || host.endsWith(`.${h}`));

export function checkDirectory(file: string, orgs: DirOrg[], known: Known): string[] {
  const errors: string[] = [];
  const err = (org: string, m: string) => errors.push(`directory/${file}: ${org}: ${m}`);
  for (const o of orgs) {
    const evIds = new Set(o.evidence.map((e) => e.id));
    if (evIds.size !== o.evidence.length) err(o.id, "repeated evidence id");
    const chIds = new Set<string>();
    const need = (ids: string[], where: string) => {
      for (const e of ids)
        if (!evIds.has(e)) err(o.id, `${where} names evidence "${e}" that the organisation does not list`);
    };
    if (!onHost(hostOf(o.website), o.officialHosts)) err(o.id, "website is not on officialHosts");
    for (const e of o.evidence) {
      if (!onHost(hostOf(e.url), o.officialHosts)) err(o.id, `evidence ${e.id} link is not on officialHosts`);
      if (e.read > o.checked) err(o.id, `evidence ${e.id} was read after the record's checked date`);
    }
    if (o.status === "read" && !o.evidence.some((e) => e.method === "read"))
      err(o.id, 'status "read" needs at least one evidence item with method "read"');
    need(o.representation.evidence, "representation");
    need(o.automatedAccess.evidence, "automatedAccess");
    for (const u of [o.automatedAccess.termsUrl, o.automatedAccess.apiUrl])
      if (u && !onHost(hostOf(u), o.officialHosts)) err(o.id, `${u} is not on officialHosts`);
    const allowed = new Set(publishedContacts[o.id] ?? []);
    for (const c of o.channels) {
      if (chIds.has(c.id)) err(o.id, `repeated channel id ${c.id}`);
      chIds.add(c.id);
      need(c.evidence, `channel ${c.id}`);
      if (contactTypes.has(c.type) && !allowed.has(c.value))
        err(
          o.id,
          `channel ${c.id}: "${c.value}" is not on the published contact list (scripts/lib/published-contacts.ts)`,
        );
      if (c.type === "email")
        err(o.id, `channel ${c.id}: email channels are not allowed in this dataset yet`);
      if (c.type === "phone" || c.type === "tty") {
        if (!/^\+1-\d{3}-\d{3}-\d{4}$|^\+1-711$|^711$/.test(c.value))
          err(o.id, `channel ${c.id}: phone must look like +1-800-555-0100`);
      }
      if (webTypes.has(c.type)) {
        if (!/^https:\/\//.test(c.value)) err(o.id, `channel ${c.id}: link must start with https://`);
        else if (!onHost(hostOf(c.value), o.officialHosts))
          err(o.id, `channel ${c.id}: link is not on officialHosts`);
      }
    }
    for (const a of o.refs.atlas) if (!known.atlas.has(a)) err(o.id, `unknown atlas id ${a}`);
    for (const a of o.refs.atlasAgencies)
      if (!known.agencies.has(`${a.region}/${a.role}`))
        err(o.id, `unknown atlas agency ${a.region}/${a.role}`);
    for (const p of o.refs.processes) if (!known.processes.has(p)) err(o.id, `unknown process id ${p}`);
    for (const p of o.refs.platforms) if (!known.platforms.has(p)) err(o.id, `unknown platform id ${p}`);
    for (const p of o.refs.insurers) if (!known.insurers.has(p)) err(o.id, `unknown insurer id ${p}`);
    for (const p of o.refs.companies) if (!known.companies.has(p)) err(o.id, `unknown company id ${p}`);
    if (!known.places.has(o.place.placeId)) err(o.id, `unknown place id ${o.place.placeId}`);
    if (o.place.region && !known.regions.has(o.place.region)) err(o.id, `unknown region ${o.place.region}`);
  }
  return errors;
}

/** Any phone-looking text in a directory file must be a listed contact (written either way round). */
export function strayPhones(file: string, text: string): string[] {
  const listed = new Set(
    Object.values(publishedContacts)
      .flat()
      .filter((v) => v.startsWith("+1-"))
      .map((v) => v.replace(/\D/g, "").slice(-10)),
  );
  const errors: string[] = [];
  for (const m of text.matchAll(phoneLike)) {
    const digits = m[0].replace(/\D/g, "").slice(-10);
    if (!listed.has(digits))
      errors.push(`directory/${file}: phone number ${m[0]} is not on the published contact list`);
  }
  return errors;
}

const readJson = (p: string) => JSON.parse(readFileSync(p, "utf8")) as Record<string, unknown>;

/** Ids that other datasets own. Missing files give empty sets, so a small test repository still works. */
export function loadKnown(root: string): Known {
  const k: Known = {
    atlas: new Set(),
    regions: new Set(),
    agencies: new Set(),
    places: new Set(),
    processes: new Set(),
    platforms: new Set(),
    insurers: new Set(),
    companies: new Set(),
  };
  const ds = (n: string, f: string) => path.join(root, "datasets", n, f);
  const atlasDir = path.join(root, "datasets", "atlas");
  if (existsSync(atlasDir))
    for (const f of readdirSync(atlasDir).filter((n) => /^[a-z]{2}\.json$/.test(n))) {
      const a = readJson(path.join(atlasDir, f)) as {
        registries?: { id: string }[];
        regions?: { code: string; agencies?: { role: string }[] }[];
      };
      for (const r of a.registries ?? []) k.atlas.add(r.id);
      for (const r of a.regions ?? []) {
        k.regions.add(r.code);
        for (const g of r.agencies ?? []) k.agencies.add(`${r.code}/${g.role}`);
      }
    }
  if (existsSync(ds("places", "us.json")))
    for (const p of (readJson(ds("places", "us.json")).places as { id: string; parent?: string }[]) ?? []) {
      k.places.add(p.id);
      if (p.parent) k.places.add(p.parent); // the country id, such as US
    }
  if (existsSync(ds("processes", "learned.json")))
    for (const p of (readJson(ds("processes", "learned.json")).processes as { id: string }[]) ?? [])
      k.processes.add(p.id);
  for (const f of ["consumer", "fintech", "business", "wealth-lending"])
    if (existsSync(ds("platforms", `${f}.json`)))
      for (const r of (readJson(ds("platforms", `${f}.json`)).records as { id: string }[]) ?? [])
        k.platforms.add(r.id);
  if (existsSync(ds("insurers", "us-insurers.json")))
    for (const r of (readJson(ds("insurers", "us-insurers.json")).records as { id: string }[]) ?? [])
      k.insurers.add(r.id);
  if (existsSync(ds("companies", "rewards.json")))
    for (const r of (readJson(ds("companies", "rewards.json")).programs as { id: string }[]) ?? [])
      k.companies.add(r.id);
  return k;
}

/** Run every directory check for a repository checkout. */
export function validateDirectory(root: string, files: string[]): string[] {
  const dir = path.join(root, "datasets", "directory");
  const known = loadKnown(root);
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const f of files) {
    const p = path.join(dir, f);
    if (!existsSync(p)) continue;
    const text = readFileSync(p, "utf8");
    errors.push(...strayPhones(f, text));
    let data: { orgs?: DirOrg[] };
    try {
      data = JSON.parse(text);
    } catch {
      continue; // reported by the schema pass
    }
    const orgs = data.orgs ?? [];
    for (const o of orgs) {
      if (seen.has(o.id)) errors.push(`directory/${f}: ${o.id}: id is also used in another file`);
      seen.add(o.id);
    }
    errors.push(...checkDirectory(f, orgs, known));
  }
  return errors;
}
