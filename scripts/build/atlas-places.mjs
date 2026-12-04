#!/usr/bin/env node
/**
 * @purpose Generate datasets/atlas/places.json: every country (ISO 3166-1) and every
 *          first-level region (ISO 3166-2), with English names, from Unicode CLDR.
 * @why     The research queue and the finder need the whole world, not only the countries
 *          we have researched. CLDR is under the Unicode License v3, which lets us copy and
 *          publish the data with its notice. We run this once per CLDR release; the site
 *          reads the JSON and has no runtime dependency on CLDR.
 *
 * Usage (from the repository root):
 *   mkdir -p /tmp/cldr && cd /tmp/cldr
 *   B=https://raw.githubusercontent.com/unicode-org/cldr/release-48
 *   curl -sSfO $B/common/supplemental/subdivisions.xml
 *   curl -sSf -o subdivisions_en.xml $B/common/subdivisions/en.xml
 *   curl -sSf -o main_en.xml $B/common/main/en.xml
 *   curl -sSfO $B/common/validity/region.xml
 *   curl -sSfO $B/LICENSE
 *   cd - && node scripts/build/atlas-places.mjs /tmp/cldr
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const release = "release-48";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "datasets/atlas/places.json");
const dir = process.argv[2];
if (!dir) {
  console.error("Give the folder that holds the CLDR files. See the comment at the top.");
  process.exit(1);
}
const read = (f) => readFileSync(path.join(dir, f), "utf8");

// CLDR region codes that ISO 3166-1 does not assign to a country.
const notIso = new Set(["AC", "CP", "CQ", "DG", "EA", "IC", "TA", "XK"]);

/** Expand CLDR's compact ranges, such as "AL~M", into AL, AM. */
function expand(token) {
  const [from, to] = token.split("~");
  if (!to) return [from];
  const start = from.charCodeAt(from.length - 1);
  const end = to.charCodeAt(0);
  const stem = from.slice(0, -1);
  return Array.from({ length: end - start + 1 }, (_, i) => stem + String.fromCharCode(start + i));
}

const validity = read("region.xml");
const regular = validity.match(/idStatus='regular'>[^<]*<!--[^>]*-->([\s\S]*?)<\/id>/)?.[1] ?? "";
const codes = regular
  .split(/\s+/)
  .filter(Boolean)
  .flatMap(expand)
  .filter((c) => /^[A-Z]{2}$/.test(c) && !notIso.has(c));

/**
 * CLDR's XML escapes some characters, such as "&amp;" in "Antigua &amp; Barbuda". Decode
 * them, so names hold plain text. The validator rejects any HTML entity left in a name.
 */
const decode = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(Number.parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" })[e]);

const main = read("main_en.xml");
const territory = new Map(
  [...main.matchAll(/<territory type="([A-Z]{2})"( alt="[a-z-]+")?>([^<]+)<\/territory>/g)]
    .filter((m) => !m[2])
    .map((m) => [m[1], decode(m[3])]),
);

// CLDR marks a few names with a footnote sign, such as "Île-de-France²"; drop it.
const clean = (name) =>
  decode(name)
    .replace(/[\u00b2\u00b3\u00b9]+$/u, "")
    .trim();
const names = new Map(
  [...read("subdivisions_en.xml").matchAll(/<subdivision type="([a-z0-9]+)">([^<]+)<\/subdivision>/g)].map(
    (m) => [m[1], clean(m[2])],
  ),
);
const groups = new Map(
  [...read("subdivisions.xml").matchAll(/<subgroup type="([A-Za-z0-9]+)" contains="([^"]+)"\/>/g)].map(
    (m) => [m[1], m[2].split(" ")],
  ),
);

/** CLDR writes "usca"; ISO 3166-2 writes "US-CA". */
const iso = (country, id) => `${country}-${id.slice(2).toUpperCase()}`;

const countries = codes
  .map((code) => ({ code: code.toLowerCase(), name: territory.get(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

const subdivisions = codes.flatMap((code) =>
  (groups.get(code) ?? []).map((id) => {
    const children = groups.get(id) ?? [];
    return {
      code: iso(code, id),
      // Overseas parts listed by country code (FR-BL) take the territory's own name.
      name: names.get(id) ?? territory.get(id.slice(2).toUpperCase()) ?? iso(code, id),
      country: code.toLowerCase(),
      ...(children.length > 0
        ? { parts: children.map((c) => ({ code: iso(code, c), name: names.get(c) ?? iso(code, c) })) }
        : {}),
    };
  }),
);

const licence = read("LICENSE").split("\n")[0]?.trim();
writeFileSync(
  out,
  `${JSON.stringify(
    {
      version: release,
      source: `Unicode CLDR ${release}: common/validity/region.xml, common/main/en.xml, common/supplemental/subdivisions.xml, common/subdivisions/en.xml`,
      sourceUrl: `https://github.com/unicode-org/cldr/tree/${release}`,
      licence: licence || "UNICODE LICENSE V3",
      licenceUrl: `https://github.com/unicode-org/cldr/blob/${release}/LICENSE`,
      notice: "Copyright © 2004-2025 Unicode, Inc. Used under the Unicode License v3.",
      about:
        "Every country (ISO 3166-1 alpha-2, from CLDR's regular region codes) and its first-level regions (ISO 3166-2, from CLDR's subdivision groups). 'parts' lists the second level where CLDR groups one, such as the departments of a French region. Names are CLDR's English names.",
      countries,
      subdivisions,
    },
    null,
    2,
  )}\n`,
);
console.log(`Wrote ${countries.length} countries and ${subdivisions.length} first-level regions to ${out}`);
