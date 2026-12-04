#!/usr/bin/env node
/**
 * @purpose Replace every Tax Foundation value in datasets/places with a value read from a government source,
 *          drop the measures that have no reusable government source, and empty (null) the rest.
 * @why     The Tax Foundation licenses its tables CC BY-NC 4.0, which does not fit a CC BY 4.0 repository (D-73).
 *          The new values live in places-gov-values.json, each with its source URL and the day we read it. A value
 *          with no government source yet becomes null with a note. Nothing is estimated or copied from an aggregator.
 *
 * Usage:
 *   node scripts/build/places-gov-sources.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const usPath = path.join(root, "datasets/places/us.json");
const criteriaPath = path.join(root, "datasets/places/criteria.json");
const ledger = JSON.parse(readFileSync(path.join(root, "scripts/build/places-gov-values.json"), "utf8"));
const us = JSON.parse(readFileSync(usPath, "utf8"));
const criteriaFile = JSON.parse(readFileSync(criteriaPath, "utf8"));

const addDays = (day, n) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** A value rests on the Tax Foundation when its text, note or source names it (or a page that repeats it). */
const isTaxFoundation = (v) => /tax ?foundation|rocketmortgage/i.test(JSON.stringify(v));
const stateOf = (pid) => (/^US-[A-Z]{2}$/.test(pid) ? pid.slice(3) : null);

const drop = new Set(ledger.drop);
const stats = { replaced: {}, nulled: {}, dropped: {}, scrubbed: 0 };
const bump = (bag, m) => {
  bag[m] = (bag[m] ?? 0) + 1;
};

for (const [pid, byCriterion] of Object.entries(us.values)) {
  for (const [m, cur] of Object.entries(byCriterion)) {
    if (drop.has(m)) {
      delete byCriterion[m];
      bump(stats.dropped, m);
      continue;
    }
    const scrub = ledger.scrub[`${pid}|${m}`];
    if (scrub) {
      // Remove a clause that repeats an old aggregator figure. Each pattern must match, or the run stops.
      let text = JSON.stringify(cur);
      for (const [pattern, to] of scrub) {
        const re = new RegExp(pattern);
        if (!re.test(text)) throw new Error(`scrub pattern not found: ${pid} ${m}`);
        text = text.replace(re, JSON.stringify(to).slice(1, -1));
      }
      byCriterion[m] = { ...JSON.parse(text), checkedBy: ledger.checkedBy };
      stats.scrubbed += 1;
      continue;
    }
    if (!isTaxFoundation(cur)) continue;
    const st = stateOf(pid);
    const hit = st ? ledger.values[m]?.[st] : undefined;
    if (hit) {
      byCriterion[m] = {
        value: hit.value,
        unit: typeof hit.value === "number" ? "percent" : "text",
        asOf: hit.asOf,
        note: hit.note,
        source: { url: hit.url, publisher: hit.publisher, status: "read", checked: ledger.checked },
        checked: ledger.checked,
        checkedBy: ledger.checkedBy,
        nextCheck: addDays(ledger.checked, 365),
      };
      bump(stats.replaced, m);
    } else {
      byCriterion[m] = {
        value: null,
        note: "The earlier value was removed for the CC BY 4.0 release (D-73) because its source licence does not allow reuse. No government page has been read for this value yet. Left empty rather than guessed.",
        source: null,
        checked: ledger.checked,
        checkedBy: ledger.checkedBy,
        nextCheck: addDays(ledger.checked, 365),
      };
      bump(stats.nulled, m);
    }
  }
}

if (!us.runs.some((r) => r.id === ledger.checkedBy)) {
  us.runs.push({ id: ledger.checkedBy, file: "places-gov-values.json", imported: ledger.checked });
}
criteriaFile.criteria = criteriaFile.criteria.filter((c) => !drop.has(c.id));

const left = JSON.stringify(us).match(/tax ?foundation|rocketmortgage/gi);
if (left) throw new Error(`${left.length} Tax Foundation mentions remain`);

writeFileSync(usPath, `${JSON.stringify(us, null, 2)}\n`);
writeFileSync(criteriaPath, `${JSON.stringify(criteriaFile, null, 2)}\n`);
console.log(JSON.stringify(stats, null, 2));
