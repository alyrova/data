#!/usr/bin/env node
/**
 * @purpose Import reference values from outside sources into datasets/sources/, propose
 *          Wikidata ids for atlas places, and cross-check the sources against the atlas.
 * @why     Doc 35 (data standards and design). Outside values are kept as dated, hashed
 *          snapshots beside the atlas, never written into it. Every difference becomes a row for
 *          the daily research run. The rules live in scripts/lib/sources.ts.
 *
 * Usage (from the repository root):
 *   node scripts/build/sources-import.mjs                 # fetch the Factbook copy and Natural Earth, write all files
 *   node scripts/build/sources-import.mjs --check         # no network: rebuild the cross-check from the snapshots
 *   node scripts/build/sources-import.mjs --wikidata      # also run the recorded Wikidata query (needs query.wikidata.org)
 *   node scripts/build/sources-import.mjs --today=2026-11-20
 *
 * Sources (see the README in datasets/sources/):
 *   - The World Factbook. The CIA ended it on 4 February 2026 and every page now shows that notice.
 *     The last edition is read from the factbook/factbook.json copy, which refreshed weekly from
 *     cia.gov until then. Every value is marked "from mirror".
 *   - Natural Earth 5.1.2 (public domain): ISO, FIPS 10-4 and Wikidata ids for countries and regions.
 *   - Wikidata (CC0): the query is recorded in wikidata.json; it runs only with --wikidata.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  canonical,
  crossCheck,
  factbookFields,
  nameKey,
  proposeQids,
  queueRows,
  sha256,
  sourcesDir,
  summarise,
} from "../lib/sources.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
/** The countries the atlas holds, in the order the site lists them. A test checks this against the files. */
const atlasCountries = ["us", "it", "es", "fr", "ca", "mx", "nl", "pt", "ch", "sg", "hk", "au", "ae"];
const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const today = option("today") ?? new Date().toISOString().slice(0, 10);
const dir = sourcesDir(root);
const write = (name, data) => writeFileSync(path.join(dir, name), `${JSON.stringify(data, null, 2)}\n`);
const readJson = (name) => JSON.parse(readFileSync(path.join(dir, name), "utf8"));
/** JSON Lines: one record per line. Used for the Factbook, which is too big for one formatted file. */
const writeLines = (name, rows) =>
  writeFileSync(path.join(dir, name), `${rows.map((r) => JSON.stringify(r)).join("\n")}\n`);
const readLines = (name) =>
  readFileSync(path.join(dir, name), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));

const factbookRaw = "https://raw.githubusercontent.com/factbook/factbook.json/master";
const factbookCodes =
  "https://raw.githubusercontent.com/factbook/factbook/master/factbook-codes/data/codes.csv";
const neTag = "v5.1.2";
const neRaw = `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/${neTag}/geojson`;
const regionFolder = {
  Africa: "africa",
  Antarctica: "antarctica",
  "Australia-Oceania": "australia-oceania",
  "Central America and Caribbean": "central-america-n-caribbean",
  "Central Asia": "central-asia",
  "East & Southeast Asia": "east-n-southeast-asia",
  Europe: "europe",
  "Middle East": "middle-east",
  "North America": "north-america",
  Oceans: "oceans",
  "South America": "south-america",
  "South Asia": "south-asia",
  World: "world",
};

async function get(url, tries = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(120_000),
        headers: { "user-agent": "alyrova-sources-import/1.0" },
      });
      if (!res.ok) throw Object.assign(new Error(`${res.status} ${url}`), { status: res.status });
      return new Uint8Array(await res.arrayBuffer());
    } catch (e) {
      if (attempt >= tries || e.status === 404) throw e;
    }
  }
}

/** A small CSV reader: quoted fields, commas inside quotes. Enough for codes.csv. */
function csv(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/).filter(Boolean)) {
    const cells = [];
    let cur = "";
    let quoted = false;
    for (const ch of line) {
      if (ch === '"') quoted = !quoted;
      else if (ch === "," && !quoted) {
        cells.push(cur);
        cur = "";
      } else cur += ch;
    }
    cells.push(cur);
    rows.push(cells);
  }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

function atlasView() {
  const atlasDir = path.join(root, "datasets/atlas");
  const places = JSON.parse(readFileSync(path.join(atlasDir, "places.json"), "utf8"));
  const codes = atlasCountries;
  return {
    places: {
      countries: places.countries,
      subdivisions: places.subdivisions.map(({ code, name, country }) => ({ code, name, country })),
    },
    countries: codes.map((code) => {
      const d = JSON.parse(readFileSync(path.join(atlasDir, `${code}.json`), "utf8"));
      return {
        country: d.country,
        name: d.name,
        languages: d.languages ?? [],
        legal: d.legal
          ? { system: d.legal.system, government: d.legal.government, constitution: d.legal.constitution }
          : undefined,
        regions: (d.regions ?? []).map((r) => ({ code: r.code, name: r.name })),
        registries: (d.registries ?? []).map((r) => ({ id: r.id, name: r.name })),
      };
    }),
  };
}

const neIso = (p) => {
  const iso = p.ISO_A2_EH && p.ISO_A2_EH !== "-99" ? p.ISO_A2_EH : p.ISO_A2;
  return iso && iso !== "-99" ? iso.toLowerCase() : null;
};

async function importNaturalEarth() {
  const a0bytes = await get(`${neRaw}/ne_10m_admin_0_countries.geojson`);
  const a1bytes = await get(`${neRaw}/ne_10m_admin_1_states_provinces.geojson`);
  const a0 = JSON.parse(new TextDecoder().decode(a0bytes));
  const a1 = JSON.parse(new TextDecoder().decode(a1bytes));
  const countries = [];
  const seen = new Set();
  for (const f of a0.features) {
    const p = f.properties;
    const iso = neIso(p);
    if (!iso || seen.has(iso)) continue;
    seen.add(iso);
    countries.push({
      iso,
      fips: p.FIPS_10 && p.FIPS_10 !== "-99" ? p.FIPS_10.toLowerCase() : null,
      qid: /^Q\d+$/.test(p.WIKIDATAID ?? "") ? p.WIKIDATAID : null,
      name: p.NAME_EN || p.NAME,
    });
  }
  const regions = [];
  const seenRegion = new Set();
  for (const f of a1.features) {
    const p = f.properties;
    const code = p.iso_3166_2;
    if (!code || !/^[A-Z]{2}-[A-Z0-9]{1,3}$/.test(code) || seenRegion.has(code)) continue;
    seenRegion.add(code);
    regions.push({
      code,
      country: code.slice(0, 2).toLowerCase(),
      name: p.name_en || p.name,
      qid: /^Q\d+$/.test(p.wikidataid ?? "") ? p.wikidataid : null,
      geonamesId: Number.isInteger(p.gn_id) && p.gn_id > 0 ? p.gn_id : null,
      type: p.type_en ?? "",
    });
  }
  countries.sort((x, y) => x.iso.localeCompare(y.iso));
  regions.sort((x, y) => x.code.localeCompare(y.code));
  const records = { countries, regions };
  return {
    meta: {
      id: "natural-earth",
      title: "Natural Earth 1:10m admin 0 (countries) and admin 1 (states, provinces)",
      officialUrl: "https://www.naturalearthdata.com/about/",
      officialStatus: "Maintained. Release 5.1.2 is the version pinned here.",
      officialCheckedOn: today,
      retrievedFrom: `${neRaw}/ (ne_10m_admin_0_countries.geojson sha256 ${sha256(a0bytes)}, ne_10m_admin_1_states_provinces.geojson sha256 ${sha256(a1bytes)})`,
      retrievedOn: today,
      fromMirror: false,
      mirrorNote:
        "The GitHub repository is Natural Earth's own published source. Only codes, names and ids are kept; no boundaries.",
      licence: "Public domain",
      licenceUrl: "https://www.naturalearthdata.com/about/",
      licenceNote:
        "'All versions of Natural Earth raster + vector map data found on this website are in the public domain.' Its Wikidata ids are Wikidata's identifiers (CC0) as Natural Earth recorded them, not values we read from Wikidata.",
      contentSha256: sha256(canonical(records)),
      records: countries.length + regions.length,
    },
    ...records,
  };
}

async function importFactbook(neCountries) {
  const codes = csv(new TextDecoder().decode(await get(factbookCodes)));
  const byFips = new Map(neCountries.filter((c) => c.fips).map((c) => [c.fips, c.iso]));
  // Where Natural Earth has no FIPS code for a country, join by exact name key instead.
  const places = JSON.parse(readFileSync(path.join(root, "datasets/atlas/places.json"), "utf8"));
  const byName = new Map([
    ...places.countries.map((c) => [nameKey(c.name), c.code]),
    ...neCountries.map((c) => [nameKey(c.name), c.iso]),
  ]);
  const join = (code, fields) => {
    const fips = byFips.get(code);
    if (fips) return { iso: fips, isoMethod: "GEC code equals Natural Earth FIPS_10" };
    const named = byName.get(nameKey(fields.name));
    return named
      ? { iso: named, isoMethod: "Exact name match (Natural Earth or CLDR); no FIPS_10 match" }
      : { iso: null, isoMethod: "No match: not an ISO 3166-1 country, or a different name" };
  };
  const entities = [];
  const missing = [];
  for (let i = 0; i < codes.length; i += 10) {
    const batch = await Promise.all(
      codes.slice(i, i + 10).map(async (c) => {
        const folder = regionFolder[c.Region];
        if (!folder) return { c, error: `no folder for region ${c.Region}` };
        // The copy files a few countries under another region than codes.csv (Armenia,
        // Azerbaijan and Georgia are in central-asia). Try the listed folder, then the others.
        const folders = [folder, ...Object.values(regionFolder).filter((f) => f !== folder)];
        let error = "";
        for (const f of folders) {
          try {
            return { c, bytes: await get(`${factbookRaw}/${f}/${c.Code}.json`, 1), folder: f };
          } catch (e) {
            error = String(e);
          }
        }
        return { c, error };
      }),
    );
    for (const { c, bytes, error, folder } of batch) {
      if (!bytes) {
        missing.push(`${c.Code} (${error})`);
        continue;
      }
      const raw = JSON.parse(new TextDecoder().decode(bytes));
      const fields = factbookFields(raw, c.Name);
      entities.push({
        gec: c.Code,
        ...join(c.Code, fields),
        category: c.Category,
        region: c.Region,
        file: `${folder}/${c.Code}.json`,
        rawSha256: sha256(bytes),
        fields,
      });
    }
  }
  entities.sort((a, b) => a.gec.localeCompare(b.gec));
  return {
    meta: {
      id: "factbook",
      title: "The World Factbook (Central Intelligence Agency), last edition",
      officialUrl: "https://www.cia.gov/the-world-factbook/",
      officialStatus:
        "Ended. The CIA's page, dated 4 February 2026, says the Factbook 'has sunset'. Every Factbook address, the archives included, now shows that notice. No official edition or archive is published.",
      officialCheckedOn: today,
      retrievedFrom: `${factbookRaw}/<region>/<code>.json (codes from ${factbookCodes})`,
      retrievedOn: today,
      fromMirror: true,
      mirrorNote:
        "factbook/factbook.json: a copy of the cia.gov country profiles in the CIA's own JSON format, refreshed weekly from cia.gov from August 2021 until the shutdown. Its newest facts are from December 2025. We could not read the last commit date from this sandbox, so the exact edition date is not confirmed. Every value here is from the mirror, not from cia.gov.",
      licence: "Public domain (United States Government work)",
      licenceUrl:
        "https://www.govinfo.gov/content/pkg/USCODE-2020-title17/html/USCODE-2020-title17-chap1-sec105.htm",
      licenceNote:
        "17 U.S.C. 105: no copyright in works of the US Government. The CIA's own statement that the Factbook 'is in the public domain' was on its FAQ page, which now shows only the shutdown notice. The CIA seal and some photographs are not covered.",
      contentSha256: sha256(canonical(entities)),
      records: entities.length,
    },
    missing,
    entities,
  };
}

const wikidataQuery = `# Countries, their codes and the facts we compare, from Wikidata (CC0).
SELECT ?item ?iso2 ?fips ?label ?capital ?capitalLabel ?form ?formLabel ?language ?languageLabel ?currency ?currencyCode ?timezone ?timezoneLabel WHERE {
  ?item wdt:P297 ?iso2 .
  OPTIONAL { ?item wdt:P901 ?fips }
  OPTIONAL { ?item wdt:P36 ?capital }
  OPTIONAL { ?item wdt:P122 ?form }
  OPTIONAL { ?item wdt:P37 ?language }
  OPTIONAL { ?item wdt:P38 ?currency . OPTIONAL { ?currency wdt:P498 ?currencyCode } }
  OPTIONAL { ?item wdt:P421 ?timezone }
  ?item rdfs:label ?label . FILTER(LANG(?label) = "en")
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en" . }
}`;
const wikidataEndpoint = "https://query.wikidata.org/sparql";

async function importWikidata(previous) {
  const attempts = previous?.attempts ?? [];
  let entities = [];
  let result;
  try {
    const url = `${wikidataEndpoint}?format=json&query=${encodeURIComponent(wikidataQuery)}`;
    const body = JSON.parse(new TextDecoder().decode(await get(url)));
    entities = body.results.bindings;
    result = `ok, ${entities.length} rows`;
  } catch (e) {
    result = `failed: ${[e?.message, e?.cause?.message].filter(Boolean).join(" / ") || String(e)}`;
  }
  attempts.push({ on: today, route: "scripts/sources-import.mjs --wikidata (direct)", result });
  return { entities, attempts };
}

/* ---------- Run ---------- */

let factbook;
let naturalEarth;
if (args.includes("--check")) {
  factbook = { ...readJson("factbook.json"), entities: readLines("factbook.jsonl") };
  naturalEarth = readJson("natural-earth.json");
  const fbHash = sha256(canonical(factbook.entities));
  const neHash = sha256(canonical({ countries: naturalEarth.countries, regions: naturalEarth.regions }));
  if (fbHash !== factbook.meta.contentSha256 || neHash !== naturalEarth.meta.contentSha256) {
    console.error("A snapshot no longer matches its recorded hash. Re-import it; do not edit it by hand.");
    process.exit(1);
  }
} else {
  naturalEarth = await importNaturalEarth();
  write("natural-earth.json", naturalEarth);
  console.log(
    `Natural Earth: ${naturalEarth.countries.length} countries, ${naturalEarth.regions.length} regions.`,
  );
  factbook = await importFactbook(naturalEarth.countries);
  const { entities, ...head } = factbook;
  write("factbook.json", { ...head, recordsFile: "factbook.jsonl" });
  writeLines("factbook.jsonl", entities);
  console.log(`Factbook: ${factbook.entities.length} entities, ${factbook.missing.length} not fetched.`);
}

const wikidataFile = (() => {
  try {
    return readJson("wikidata.json");
  } catch {
    return null;
  }
})();
const wikidata = {
  meta: {
    id: "wikidata",
    title: "Wikidata: countries, codes, capitals, forms of government, languages, currencies, time zones",
    officialUrl: "https://www.wikidata.org/wiki/Wikidata:Licensing",
    officialStatus: "Live. Structured data in the main, property and lexeme namespaces is CC0.",
    officialCheckedOn: wikidataFile?.meta.officialCheckedOn ?? today,
    retrievedFrom: wikidataEndpoint,
    retrievedOn: wikidataFile?.meta.retrievedOn ?? "never",
    fromMirror: false,
    mirrorNote: "No mirror used. A copy of Wikidata we could not verify as faithful is not used.",
    licence: "CC0 1.0",
    licenceUrl: "https://www.wikidata.org/wiki/Wikidata:Licensing",
    licenceNote: "Structured data is CC0. Text in other namespaces is CC BY-SA, and we take none of it.",
    contentSha256: wikidataFile?.meta.contentSha256 ?? null,
    records: wikidataFile?.entities?.length ?? 0,
  },
  endpoint: wikidataEndpoint,
  query: wikidataQuery,
  attempts: wikidataFile?.attempts ?? [],
  entities: wikidataFile?.entities ?? [],
};
if (args.includes("--wikidata")) {
  const { entities, attempts } = await importWikidata(wikidataFile);
  wikidata.attempts = attempts;
  if (entities.length) {
    wikidata.entities = entities;
    wikidata.meta.retrievedOn = today;
    wikidata.meta.contentSha256 = sha256(canonical(entities));
    wikidata.meta.records = entities.length;
  }
  console.log(`Wikidata: ${attempts.at(-1)?.result}`);
}
write("wikidata.json", wikidata);

const atlas = atlasView();
const sources = {
  factbook: factbook.entities,
  naturalEarth: { countries: naturalEarth.countries, regions: naturalEarth.regions },
};
const proposals = proposeQids(atlas, sources);
write("qid-proposals.json", {
  recordsFile: "qid-proposals.jsonl",
  generated: today,
  note: "Proposed only. Nothing here is written to the atlas. Methods: code+name = the ISO code and the name both match Natural Earth (strong); code-only = the code matches and the name differs, Natural Earth's name in brackets (weak); no-source = no source had an id (none); needs-wikidata = an authority, to be matched by kind, country and name in a live Wikidata run. All need a person's review.",
});
writeLines("qid-proposals.jsonl", proposals);

const rows = crossCheck(atlas, sources);
const summary = summarise(rows);
const kinds = ["country", "subdivision", "authority"];
const qids = Object.fromEntries(
  ["strong", "weak", "none"].map((c) => [
    c,
    Object.fromEntries(
      kinds.map((k) => [k, proposals.filter((p) => p.kind === k && p.confidence === c).length]),
    ),
  ]),
);
const notJoined = factbook.entities.filter((e) => !e.iso).map((e) => `${e.gec} ${e.fields.name}`);
write("crosscheck.json", {
  generated: today,
  inputs: [
    { id: "factbook", contentSha256: factbook.meta.contentSha256 },
    { id: "natural-earth", contentSha256: naturalEarth.meta.contentSha256 },
    { id: "wikidata", contentSha256: wikidata.meta.contentSha256 },
  ],
  summary,
  joins: {
    factbookEntities: factbook.entities.length,
    joinedToIso: factbook.entities.length - notJoined.length,
    notJoined,
  },
  qids,
  rows,
});
const names = new Map([
  ...atlas.places.countries.map((c) => [c.code, c.name]),
  ...atlas.places.subdivisions.map((s) => [s.code, s.name]),
]);
write("queue.json", { generated: today, rows: queueRows(rows, names, today) });

console.log(
  `Cross-check: ${summary.totals.agree} agree, ${summary.totals.differ} differ (${summary.highPriority} high priority), ${summary.totals.gap} gaps.`,
);
console.log(
  `Q-ids: strong ${JSON.stringify(qids.strong)}, weak ${JSON.stringify(qids.weak)}, none ${JSON.stringify(qids.none)}.`,
);
