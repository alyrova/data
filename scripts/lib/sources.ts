/**
 * @purpose Reference values imported from outside sources (the World Factbook, Natural Earth,
 *          Wikidata), the proposed Wikidata ids for atlas places, and the cross-check of those
 *          sources against the atlas. Pure functions only; the import is
 *          `scripts/build/sources-import.mjs`.
 * @why     Doc 35 (data standards and design). Outside values never overwrite the atlas. They
 *          are kept as dated, hashed snapshots, compared field by field, and every disagreement
 *          goes to the research queue for a person to settle on the official page.
 */
import { createHash } from "node:crypto";
import path from "node:path";

/* ---------- Shapes ---------- */

/** Where a snapshot came from. Every snapshot file starts with this. */
export type SourceMeta = {
  id: string;
  title: string;
  /** The owner's own page for the source. */
  officialUrl: string;
  /** What the owner's page said when we checked it. */
  officialStatus: string;
  officialCheckedOn: string;
  /** Where we actually read the data, if not from the owner. */
  retrievedFrom: string;
  retrievedOn: string;
  /** True when the values come from a copy, not the owner. Every value is marked so. */
  fromMirror: boolean;
  mirrorNote: string;
  licence: string;
  licenceUrl: string;
  licenceNote: string;
  /** sha256 of the canonical JSON of the snapshot's records. */
  contentSha256: string;
  records: number;
};

export type FactbookFields = {
  name: string;
  longName: string;
  governmentType: string;
  capital: string;
  capitalTimeDifference: string;
  daylightSaving: string;
  timeZoneNote: string;
  administrativeDivisions: string;
  legalSystem: string;
  independence: string;
  constitution: string;
  suffrage: string;
  chiefOfState: string;
  headOfGovernment: string;
  cabinet: string;
  electionProcess: string;
  legislativeBranch: string;
  lowerChamber: string;
  upperChamber: string;
  judicialBranch: string;
  languages: string;
  currency: string;
  /** ISO 4217 code read from the currency text, such as EUR. Empty if none is given. */
  currencyCode: string;
  memberships: string;
};

export type FactbookEntity = {
  /** The Factbook's own code (GEC, formerly FIPS 10-4), such as gm for Germany. */
  gec: string;
  /** ISO 3166-1 alpha-2, lower case, found by joining GEC to Natural Earth's FIPS_10. Null if none. */
  iso: string | null;
  /** How the ISO code was found. A name match is weaker than a code match. */
  isoMethod: string;
  /** The file in the copy, such as europe/gm.json. */
  file: string;
  category: string;
  region: string;
  /** sha256 of the file exactly as downloaded. */
  rawSha256: string;
  fields: FactbookFields;
};

export type NaturalEarthCountry = { iso: string; fips: string | null; qid: string | null; name: string };
export type NaturalEarthRegion = {
  code: string;
  country: string;
  name: string;
  qid: string | null;
  geonamesId: number | null;
  type: string;
};

type Confidence = "strong" | "weak" | "none";
export type QidProposal = {
  kind: "country" | "subdivision" | "authority";
  /** Our id: an ISO code for a place, the registry id for an authority. */
  id: string;
  name: string;
  country: string;
  qid: string | null;
  confidence: Confidence;
  /**
   * How the match was made: "code+name" (the ISO code and the name both match Natural Earth),
   * "code-only (their name)", "no-source", or "needs-wikidata" (authorities, matched in a live run).
   */
  method: string;
  /** Always "proposed". Nobody's id is accepted until a person reviews it. */
  status: "proposed" | "unmatched";
  /** Set where an atlas file already holds this place, so review can start there. */
  inAtlas: boolean;
};

export type Verdict = "agree" | "differ" | "gap";
export type CheckRow = {
  country: string;
  place: string;
  field: string;
  verdict: Verdict;
  atlas: string | null;
  factbook: string | null;
  naturalEarth: string | null;
  note: string;
  /** high: the two outside sources agree with each other and not with us. */
  priority: "high" | "low";
};

/** A row for the daily research run. Same keys as `nextBatch` items, plus the evidence. */
export type QueueRow = {
  place: string;
  name: string;
  topic: string;
  status: "disagreement";
  priority: "high" | "low";
  field: string;
  atlas: string | null;
  factbook: string | null;
  naturalEarth: string | null;
  note: string;
  raised: string;
};

/* ---------- Text helpers ---------- */

const entities: Record<string, string> = {
  amp: "&",
  nbsp: " ",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  "#39": "'",
};

/** Factbook text comes as HTML fragments. Keep the words; turn breaks into "; ". */
export function plain(html: string | undefined | null): string {
  if (!html) return "";
  return html
    .replace(/<br\s*\/?>/gi, "; ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|nbsp|quot|apos|lt|gt|#39);/g, (_m, e: string) => entities[e] ?? "")
    .replace(/(;\s*){2,}/g, "; ")
    .replace(/\s+/g, " ")
    .replace(/^[;\s]+|[;\s]+$/g, "")
    .trim();
}

/**
 * A key for comparing names. Accents, case, punctuation and "the" go; "&" and "St." are
 * spelt out. A raw "&amp;" is NOT decoded, on purpose: an escaped name in our data is a bug
 * the check should catch.
 */
export function nameKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&(?!amp;)/g, " and ")
    .replace(/\bst\.?\s/g, "saint ")
    .replace(/\bthe\b/g, " ")
    .replace(/[^a-z0-9&;]+/g, " ")
    .trim();
}

export function sha256(text: string | Uint8Array): string {
  return createHash("sha256").update(text).digest("hex");
}

/** JSON with sorted keys, so the same records always hash the same. */
export function canonical(value: unknown): string {
  return JSON.stringify(value, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)),
        )
      : v,
  );
}

/* ---------- The Factbook ---------- */

type Node = { text?: string } & { [k: string]: Node | string | undefined };
const pick = (o: unknown, ...keys: string[]): string => {
  let cur: unknown = o;
  for (const k of keys)
    cur = cur && typeof cur === "object" ? (cur as Record<string, unknown>)[k] : undefined;
  if (typeof cur === "string") return plain(cur);
  if (cur && typeof cur === "object") {
    const n = cur as Node;
    if (typeof n.text === "string") return plain(n.text);
    // A section with sub-fields: join them as "label: value".
    return Object.entries(n)
      .map(([k, v]) => {
        const t = v && typeof v === "object" ? plain((v as Node).text) : "";
        return t ? `${k}: ${t}` : "";
      })
      .filter(Boolean)
      .join("; ");
  }
  return "";
};

/** The fields we import from one Factbook country profile, as plain text. */
export function factbookFields(raw: unknown, fallbackName: string): FactbookFields {
  const g = "Government";
  const shortName = pick(raw, g, "Country name", "conventional short form");
  const longName = pick(raw, g, "Country name", "conventional long form");
  const currency = pick(raw, "Economy", "Exchange rates", "Currency");
  const name =
    shortName && shortName !== "none" ? shortName : longName && longName !== "none" ? longName : fallbackName;
  return {
    name,
    longName: longName === "none" ? "" : longName,
    governmentType: pick(raw, g, "Government type"),
    capital: pick(raw, g, "Capital", "name"),
    capitalTimeDifference: pick(raw, g, "Capital", "time difference"),
    daylightSaving: pick(raw, g, "Capital", "daylight saving time"),
    timeZoneNote: pick(raw, g, "Capital", "time zone note"),
    administrativeDivisions: pick(raw, g, "Administrative divisions"),
    legalSystem: pick(raw, g, "Legal system"),
    independence: pick(raw, g, "Independence"),
    constitution: pick(raw, g, "Constitution"),
    suffrage: pick(raw, g, "Suffrage"),
    chiefOfState: pick(raw, g, "Executive branch", "chief of state"),
    headOfGovernment: pick(raw, g, "Executive branch", "head of government"),
    cabinet: pick(raw, g, "Executive branch", "cabinet"),
    electionProcess: pick(raw, g, "Executive branch", "election/appointment process"),
    legislativeBranch:
      pick(raw, g, "Legislative branch", "description") || pick(raw, g, "Legislative branch"),
    lowerChamber: pick(raw, g, "Legislative branch - lower chamber"),
    upperChamber: pick(raw, g, "Legislative branch - upper chamber"),
    judicialBranch: pick(raw, g, "Judicial branch"),
    languages:
      pick(raw, "People and Society", "Languages", "Languages") ||
      pick(raw, "People and Society", "Languages"),
    currency,
    currencyCode: /\(([A-Z]{3})\)/.exec(currency)?.[1] ?? "",
    memberships: pick(raw, g, "International organization participation"),
  };
}

/** The fields we cross-check, and the ones only the Factbook has (kept, cited, not compared). */
export const checkedFields = [
  "name",
  "subdivisions",
  "legalSystem",
  "governmentType",
  "constitution",
  "languages",
  "regionNames",
] as const;
export const singleSourceFields = [
  "capital",
  "capitalTimeDifference",
  "timeZoneNote",
  "independence",
  "suffrage",
  "chiefOfState",
  "headOfGovernment",
  "legislativeBranch",
  "lowerChamber",
  "upperChamber",
  "judicialBranch",
  "currency",
  "memberships",
] as const;

/** "16 states (Laender...); Baden-Wurttemberg, ..." gives 16. "50 states and 1 district" gives 51. */
export function divisionCount(text: string): number | null {
  const head = text.split(";")[0] ?? "";
  const numbers = [...head.matchAll(/\b(\d{1,3})\s+(?!\d)[a-z]/gi)].map((m) => Number(m[1]));
  return numbers.length ? numbers.reduce((a, b) => a + b, 0) : null;
}

/** The names after the first ";" in the divisions text, each with its bracketed alternatives. */
export function divisionNames(text: string): string[] {
  const i = text.indexOf(";");
  if (i < 0) return [];
  const list = text.slice(i + 1).split(/;\s*note/i)[0] ?? "";
  return list
    .split(",")
    .flatMap((part) => {
      const main = part.replace(/\(.*?\)/g, "").replace(/\*/g, "");
      const alts = [...part.matchAll(/\(([^)]+)\)/g)].map((m) => m[1] ?? "");
      return [main, ...alts];
    })
    .map(nameKey)
    .filter(Boolean);
}

const systems = [
  ["civil", /\bcivil\b/],
  ["common", /\bcommon law\b|\benglish common\b/],
  ["religious", /\bislamic\b|\bsharia\b|\breligious\b/],
  ["customary", /\bcustomary\b/],
] as const;
const systemTags = (s: string) => systems.filter(([, re]) => re.test(s.toLowerCase())).map(([t]) => t);

/** Legal system families named in each text. Agree only if they name the same families. */
export function compareLegalSystem(atlas: string, factbook: string): { verdict: Verdict; note: string } {
  const a = systemTags(atlas);
  const f = systemTags(factbook);
  if (!a.length || !f.length) return { verdict: "gap", note: "One side names no legal system family" };
  const same = a.length === f.length && a.every((t) => f.includes(t));
  if (same) return { verdict: "agree", note: `Both say ${a.join(" and ")}` };
  return {
    verdict: "differ",
    note: `Atlas: ${a.join(", ")}. Factbook: ${f.join(", ")}. A partial match counts as a difference.`,
  };
}

/** Two plain dimensions: republic or monarchy, and federal or not. Only what both texts state. */
export function compareGovernment(atlas: string, factbook: string): { verdict: Verdict; note: string } {
  const form = (s: string) =>
    /monarch|emirate|kingdom|sultanate|principality/.test(s)
      ? "monarchy"
      : /republic/.test(s)
        ? "republic"
        : null;
  const fed = (s: string) => (/federal|federation|confedera/.test(s) ? "federal" : null);
  const a = atlas.toLowerCase();
  const f = factbook.toLowerCase();
  const pairs = [
    ["form", form(a), form(f)],
    ["structure", fed(a), fed(f)],
  ] as const;
  const stated = pairs.filter(([, x, y]) => x && y);
  const conflicts = stated.filter(([, x, y]) => x !== y);
  if (conflicts.length)
    return {
      verdict: "differ",
      note: conflicts.map(([k, x, y]) => `${k}: atlas ${x}, Factbook ${y}`).join("; "),
    };
  // One side states "federal" and the other does not: worth a look, not proof.
  const oneSided = pairs.filter(([k, x, y]) => k === "structure" && Boolean(x) !== Boolean(y));
  if (oneSided.length) return { verdict: "differ", note: "Only one side calls it federal" };
  if (!stated.length) return { verdict: "gap", note: "No dimension stated by both" };
  return { verdict: "agree", note: stated.map(([k, x]) => `${k}: ${x}`).join("; ") };
}

/** Agree when every year the atlas gives for the constitution appears in the Factbook text. */
export function compareConstitution(atlas: string, factbook: string): { verdict: Verdict; note: string } {
  const years = [...atlas.matchAll(/\b(1[5-9]\d\d|20\d\d)\b/g)].map((m) => m[1] ?? "");
  if (!years.length) return { verdict: "gap", note: "The atlas gives no year" };
  const missing = years.filter((y) => !factbook.includes(y));
  return missing.length
    ? { verdict: "differ", note: `The Factbook text does not mention ${missing.join(", ")}` }
    : { verdict: "agree", note: `Both give ${years.join(", ")}` };
}

/** Names a language code may go by in the Factbook, beyond its English name. */
const languageAliases: Record<string, string[]> = {
  zh: ["chinese", "mandarin", "cantonese"],
  ms: ["malay"],
  rm: ["romansh", "romansch"],
};
const englishLanguage = new Intl.DisplayNames(["en"], { type: "language" });

/** Every atlas language should appear in the Factbook's languages text. */
export function compareLanguages(codes: string[], factbook: string): { verdict: Verdict; note: string } {
  if (!codes.length || !factbook) return { verdict: "gap", note: "One side lists no languages" };
  const text = nameKey(factbook);
  const missing = codes.filter((c) => {
    const names = [nameKey(englishLanguage.of(c) ?? c), ...(languageAliases[c] ?? [])];
    return !names.some((n) => text.includes(n));
  });
  return missing.length
    ? { verdict: "differ", note: `Not named by the Factbook: ${missing.join(", ")}` }
    : { verdict: "agree", note: `All ${codes.length} named` };
}

/* ---------- Matching and the cross-check ---------- */

export type AtlasView = {
  /** Every country and first-level region (from places.json, CLDR). */
  places: {
    countries: { code: string; name: string }[];
    subdivisions: { code: string; name: string; country: string }[];
  };
  /** The countries we hold a file for, with what we compare. */
  countries: {
    country: string;
    name: string;
    languages: string[];
    legal?: { system: string; government: string; constitution: string };
    regions: { code: string; name: string }[];
    registries: { id: string; name: string }[];
  }[];
};

export type SourceSet = {
  factbook: FactbookEntity[];
  naturalEarth: { countries: NaturalEarthCountry[]; regions: NaturalEarthRegion[] };
};

/** Q-ids for every country and subdivision, and every authority in the atlas, proposed only. */
export function proposeQids(atlas: AtlasView, sources: SourceSet): QidProposal[] {
  const held = new Set(atlas.countries.map((c) => c.country));
  const atlasRegions = new Set(atlas.countries.flatMap((c) => c.regions.map((r) => r.code)));
  const neCountry = new Map(sources.naturalEarth.countries.map((c) => [c.iso, c]));
  const neRegion = new Map(sources.naturalEarth.regions.map((r) => [r.code, r]));
  const same = (a: string, b: string) => {
    const x = nameKey(a);
    const y = nameKey(b);
    return x === y || (x.length > 3 && y.length > 3 && (x.includes(y) || y.includes(x)));
  };
  const out: QidProposal[] = [];
  for (const c of atlas.places.countries) {
    const ne = neCountry.get(c.code);
    const qid = ne?.qid ?? null;
    const confidence: Confidence = !qid ? "none" : same(c.name, ne?.name ?? "") ? "strong" : "weak";
    out.push({
      kind: "country",
      id: c.code,
      name: c.name,
      country: c.code,
      qid,
      confidence,
      method: !qid ? "no-source" : confidence === "strong" ? "code+name" : `code-only (${ne?.name})`,
      status: qid ? "proposed" : "unmatched",
      inAtlas: held.has(c.code),
    });
  }
  for (const s of atlas.places.subdivisions) {
    const ne = neRegion.get(s.code);
    const qid = ne?.qid ?? null;
    const confidence: Confidence = !qid ? "none" : same(s.name, ne?.name ?? "") ? "strong" : "weak";
    out.push({
      kind: "subdivision",
      id: s.code,
      name: s.name,
      country: s.country,
      qid,
      confidence,
      method: !qid ? "no-source" : confidence === "strong" ? "code+name" : `code-only (${ne?.name})`,
      status: qid ? "proposed" : "unmatched",
      inAtlas: atlasRegions.has(s.code),
    });
  }
  for (const c of atlas.countries)
    for (const r of c.registries)
      out.push({
        kind: "authority",
        id: r.id,
        name: r.name,
        country: c.country,
        qid: null,
        confidence: "none",
        method:
          "No source reached that names authorities with Wikidata ids. To be matched by name and country in a live Wikidata run, then reviewed",
        status: "unmatched",
        inAtlas: true,
      });
  return out;
}

const row = (
  country: string,
  place: string,
  field: string,
  verdict: Verdict,
  values: { atlas?: string | null; factbook?: string | null; naturalEarth?: string | null },
  note: string,
  priority: "high" | "low" = "low",
): CheckRow => ({
  country,
  place,
  field,
  verdict,
  atlas: values.atlas ?? null,
  factbook: values.factbook ?? null,
  naturalEarth: values.naturalEarth ?? null,
  note,
  priority,
});

/** Compare the Factbook, Natural Earth and the atlas, field by field. Never changes the atlas. */
export function crossCheck(atlas: AtlasView, sources: SourceSet): CheckRow[] {
  const fb = new Map(sources.factbook.filter((e) => e.iso).map((e) => [e.iso as string, e]));
  const ne = new Map(sources.naturalEarth.countries.map((c) => [c.iso, c]));
  const subCount = new Map<string, number>();
  for (const s of atlas.places.subdivisions) subCount.set(s.country, (subCount.get(s.country) ?? 0) + 1);
  const neCount = new Map<string, number>();
  for (const r of sources.naturalEarth.regions) neCount.set(r.country, (neCount.get(r.country) ?? 0) + 1);
  const neRegion = new Map(sources.naturalEarth.regions.map((r) => [r.code, r]));
  const rows: CheckRow[] = [];

  for (const c of atlas.places.countries) {
    const f = fb.get(c.code);
    const n = ne.get(c.code);
    // Name.
    const fName = f?.fields.name ?? null;
    const nName = n?.name ?? null;
    if (!fName && !nName)
      rows.push(
        row(c.code, c.code, "name", "gap", { atlas: c.name }, "Neither outside source has this code"),
      );
    else {
      const key = nameKey(c.name);
      const agreeF = fName !== null && nameKey(fName) === key;
      const agreeN = nName !== null && nameKey(nName) === key;
      const escaped = /&[a-z#0-9]+;/i.test(c.name);
      const verdict: Verdict = agreeF || agreeN ? "agree" : "differ";
      rows.push(
        row(
          c.code,
          c.code,
          "name",
          verdict,
          { atlas: c.name, factbook: fName, naturalEarth: nName },
          verdict === "agree"
            ? `Matches ${[agreeF && "the Factbook", agreeN && "Natural Earth"].filter(Boolean).join(" and ")}`
            : escaped
              ? "Our name holds escaped HTML (such as &amp;). A bug in our data, not a naming choice"
              : "Names differ. Usually a naming convention (CLDR's short names), not an error",
          verdict === "differ" && escaped ? "high" : "low",
        ),
      );
    }
    // First-level subdivisions: how many.
    const fCount = f ? divisionCount(f.fields.administrativeDivisions) : null;
    const aCount = subCount.get(c.code) ?? 0;
    const nCount = neCount.get(c.code) ?? null;
    if (fCount === null || aCount === 0)
      rows.push(
        row(
          c.code,
          c.code,
          "subdivisions",
          "gap",
          {
            atlas: aCount ? String(aCount) : null,
            factbook: fCount === null ? null : String(fCount),
            naturalEarth: nCount === null ? null : String(nCount),
          },
          aCount === 0 ? "CLDR lists no subdivisions" : "The Factbook gives no count",
        ),
      );
    else
      rows.push(
        row(
          c.code,
          c.code,
          "subdivisions",
          fCount === aCount ? "agree" : "differ",
          {
            atlas: String(aCount),
            factbook: String(fCount),
            naturalEarth: nCount === null ? null : String(nCount),
          },
          fCount === aCount
            ? "Same number of first-level divisions"
            : "Different counts. Sources often draw the first level differently (territories, districts)",
          fCount !== aCount && nCount === fCount ? "high" : "low",
        ),
      );
  }

  for (const c of atlas.countries) {
    const f = fb.get(c.country);
    if (!f) {
      rows.push(row(c.country, c.country, "legalSystem", "gap", {}, "No Factbook entry joined to this code"));
      continue;
    }
    const legal = c.legal;
    const add = (field: string, a: string, fbText: string, r: { verdict: Verdict; note: string }) =>
      rows.push(row(c.country, c.country, field, r.verdict, { atlas: a, factbook: fbText }, r.note));
    if (legal) {
      add(
        "legalSystem",
        legal.system,
        f.fields.legalSystem,
        compareLegalSystem(legal.system, f.fields.legalSystem),
      );
      add(
        "governmentType",
        legal.government,
        f.fields.governmentType,
        compareGovernment(legal.government, f.fields.governmentType),
      );
      add(
        "constitution",
        legal.constitution,
        f.fields.constitution,
        compareConstitution(legal.constitution, f.fields.constitution),
      );
    }
    add(
      "languages",
      c.languages.join(", "),
      f.fields.languages,
      compareLanguages(c.languages, f.fields.languages),
    );
    // Each atlas region: Natural Earth's name for the same code, and whether the Factbook names it.
    const fbNames = divisionNames(f.fields.administrativeDivisions);
    for (const r of c.regions) {
      const n = neRegion.get(r.code);
      const key = nameKey(r.name);
      const inFb = fbNames.some((x) => x === key || (key.length > 3 && (x.includes(key) || key.includes(x))));
      const inNe = n
        ? nameKey(n.name) === key || nameKey(n.name).includes(key) || key.includes(nameKey(n.name))
        : false;
      const verdict: Verdict = !n && !fbNames.length ? "gap" : inFb || inNe ? "agree" : "differ";
      rows.push(
        row(
          c.country,
          r.code,
          "regionNames",
          verdict,
          { atlas: r.name, factbook: inFb ? r.name : null, naturalEarth: n?.name ?? null },
          verdict === "agree"
            ? `Named by ${[inFb && "the Factbook", inNe && "Natural Earth"].filter(Boolean).join(" and ")}`
            : verdict === "gap"
              ? "No outside list of regions"
              : "Neither outside source uses this name for this code",
        ),
      );
    }
  }
  return rows;
}

/** Totals by verdict, by field and by country, for the page and the report. */
export function summarise(rows: CheckRow[]) {
  const zero = (): Record<Verdict, number> => ({ agree: 0, differ: 0, gap: 0 });
  const totals = zero();
  const byField: Record<string, Record<Verdict, number>> = {};
  const byCountry: Record<string, Record<Verdict, number>> = {};
  for (const r of rows) {
    totals[r.verdict] += 1;
    const f = byField[r.field] ?? zero();
    f[r.verdict] += 1;
    byField[r.field] = f;
    const c = byCountry[r.country] ?? zero();
    c[r.verdict] += 1;
    byCountry[r.country] = c;
  }
  return {
    totals,
    byField,
    byCountry,
    highPriority: rows.filter((r) => r.verdict === "differ" && r.priority === "high").length,
  };
}

/** Every difference becomes a queue row. High priority first. */
export function queueRows(rows: CheckRow[], names: Map<string, string>, raised: string): QueueRow[] {
  return rows
    .filter((r) => r.verdict === "differ")
    .map((r) => ({
      place: r.place,
      name: names.get(r.place) ?? r.place,
      topic: `crosscheck/${r.field}`,
      status: "disagreement" as const,
      priority: r.priority,
      field: r.field,
      atlas: r.atlas,
      factbook: r.factbook,
      naturalEarth: r.naturalEarth,
      note: r.note,
      raised,
    }))
    .sort((a, b) =>
      a.priority === b.priority ? a.place.localeCompare(b.place) : a.priority === "high" ? -1 : 1,
    );
}

/* ---------- Where the snapshots live ---------- */

export const sourcesDir = (root: string) => path.join(root, "datasets/sources");
