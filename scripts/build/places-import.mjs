#!/usr/bin/env node
/**
 * @purpose Build the open places data (datasets/places/us.json) from the research runs'
 *          JSON files, in the shared shape of /home/claude/research/places-schema.md.
 * @why     The research runs write one file each. This script joins them into one country file
 *          the site, the tool and the published files read. It keeps every value, unit, note and
 *          source exactly as the research wrote them, and adds only the validation fields:
 *          `checked` (the source's own date), `checkedBy` (the run) and `nextCheck` (from the
 *          criterion's freshness rule). It never fills a gap: a value the research left out
 *          stays out, and a null stays null. The validator test (places.test.ts) checks the result.
 *
 * Usage:
 *   pnpm places:import                       # from the default research folder
 *   pnpm places:import -- --from=/path/to/places
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const dir = path.join(root, "datasets/places");
const out = path.join(dir, "us.json");
const fromArg = process.argv.find((a) => a.startsWith("--from="))?.slice("--from=".length);
const from = fromArg ?? "/home/claude/research/places";

/** The research files, in the order they are merged. A later file never overwrites an earlier value. */
const runs = ["states-legal", "places-cost-risk", "company-life"];
const freshnessDays = { "tax-rate": 365, fee: 182, rule: 365, statistic: 365 };
const criteria = JSON.parse(readFileSync(path.join(dir, "criteria.json"), "utf8")).criteria.filter(
  (c) => c.country === "us",
);
const byId = new Map(criteria.map((c) => [c.id, c]));
const atlas = JSON.parse(readFileSync(path.join(root, "datasets/atlas/us.json"), "utf8"));
const stateNames = new Map(atlas.regions.map((r) => [r.code, r.name]));

const today = new Date().toISOString().slice(0, 10);
const addDays = (day, n) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const isDay = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

const warnings = [];
const places = new Map();
const values = {};
const used = [];

/** The principal regions of a metro, from whichever key the research used. */
function regionsOf(entry) {
  const raw = entry.states ?? entry.principalStates ?? entry.principal_states ?? entry.regions ?? [];
  const list = Array.isArray(raw) ? raw : String(raw).split(/[,;/-]\s*/);
  return list
    .map((s) => String(s).trim().toUpperCase())
    .map((s) => (/^[A-Z]{2}$/.test(s) ? `US-${s}` : s))
    .filter((s) => /^US-[A-Z]{2}$/.test(s));
}

for (const run of runs) {
  const file = path.join(from, `${run}.json`);
  if (!existsSync(file)) continue;
  const data = JSON.parse(readFileSync(file, "utf8"));
  const runId = `research:${run}`;
  used.push({ id: runId, file: `${run}.json`, imported: today });
  for (const [id, entry] of Object.entries(data)) {
    const state = /^US-[A-Z]{2}$/.test(id);
    const metro = /^msa-\d{5}$/.test(id);
    if (!state && !metro) continue;
    if (!entry || typeof entry !== "object" || !entry.values) {
      warnings.push(`${run}: ${id} has no values`);
      continue;
    }
    const level = state ? "region" : "metro";
    if (!places.has(id)) {
      const regions = metro ? regionsOf(entry) : undefined;
      places.set(id, {
        id,
        country: "us",
        level,
        parent: "US",
        name: entry.name ?? stateNames.get(id) ?? id,
        ...(metro ? { code: id.slice(4), codeScheme: "CBSA", regions } : {}),
      });
      if (metro && !regions.length) warnings.push(`${run}: ${id} names no principal state`);
    }
    // A metro's population sits beside its values in the research; it is a value like any other.
    const all = { ...(entry.population ? { population: entry.population } : {}), ...entry.values };
    for (const [key, v] of Object.entries(all)) {
      const c = byId.get(key);
      if (!c) {
        warnings.push(`${run}: ${id} has an unknown criterion ${key}; left out`);
        continue;
      }
      if (!c.levels.includes(level)) {
        warnings.push(`${run}: ${id} has ${key}, which is not for a ${level}; left out`);
        continue;
      }
      values[id] ??= {};
      if (values[id][key]) {
        warnings.push(`${run}: ${id} ${key} is already set by ${values[id][key].checkedBy}; kept the first`);
        continue;
      }
      if (!v || typeof v !== "object" || !("value" in v)) {
        warnings.push(`${run}: ${id} ${key} is not in the shared shape; left out`);
        continue;
      }
      const checked = isDay(v.source?.checked)
        ? v.source.checked
        : isDay(data.checked)
          ? data.checked
          : today;
      values[id][key] = {
        ...v,
        source: v.source ?? null,
        checked,
        checkedBy: runId,
        nextCheck: addDays(checked, freshnessDays[c.freshness]),
      };
    }
  }
}

if (!used.length) {
  console.log(`places:import: no research files in ${from} yet. Nothing written.`);
  process.exit(0);
}

const order = (a, b) => (a.level === b.level ? a.id.localeCompare(b.id) : a.level === "region" ? -1 : 1);
const body = {
  places: [...places.values()].sort(order),
  values: Object.fromEntries(
    Object.keys(values)
      .sort()
      .map((k) => [k, values[k]]),
  ),
};

const old = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : null;
const same = old && JSON.stringify({ places: old.places, values: old.values }) === JSON.stringify(body);
const stamp = today.replaceAll("-", ".");
const n = old?.version?.startsWith(stamp) ? Number(old.version.split("-")[1]) + (same ? 0 : 1) : 1;
const file = {
  format: "alyrova-places/1",
  country: "us",
  name: "United States",
  version: same ? old.version : `${stamp}-${n}`,
  runs: same ? old.runs : used,
  ...body,
};
writeFileSync(out, `${JSON.stringify(file, null, 2)}\n`);
const count = Object.values(values).reduce((s, v) => s + Object.keys(v).length, 0);
console.log(
  `places:import: ${places.size} places, ${count} values from ${used.map((r) => r.file).join(", ")}. Version ${file.version}.`,
);
for (const w of warnings) console.warn(`  warning: ${w}`);
