#!/usr/bin/env node
/**
 * @purpose Build the open platforms data (datasets/platforms/*.json) from the research
 *          runs' JSON files, in the shared shape of the research's platforms-schema.md.
 * @why     Four research runs wrote one file each, and 32 platforms appear in more than one.
 *          The site needs one record per platform. This script keeps every value and source the
 *          research wrote and adds only what joins the files:
 *          - `runs`: the research runs that listed the platform;
 *          - one canonical record for an id found in several runs, written once, to the file of
 *            its base run (the merge rule is below), with a `mergeNote` that says so;
 *          - drops a source that is a research run's own file on disk (not public), keeping the
 *            site's own pages, which are written as paths such as /open/product/…;
 *          - `placeholder: true` on a record the research named but did not research (no
 *            sources, and its text says it was not researched). The freshness check warns on
 *            these instead of failing.
 *          It never fills a gap: a null stays null. platforms.test.ts checks the result.
 *
 * The merge rule: the base is the record from the most specialised run (wealth and lending,
 * then fintech), as the research's own merges did; between business and consumer, the deeper
 * record (`deep` before `breadth` before `brief`), then business. Scalars come from the base, or the first other run that has a value. Lists are
 * the union, base first. Sources are the union by address. `checked` is the latest, `nextCheck`
 * the earliest.
 *
 * Usage:
 *   pnpm platforms:import                     # from the default folder
 *   pnpm platforms:import -- --from=/path/to/research
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = path.join(root, "datasets/platforms");
const fromArg = process.argv.find((a) => a.startsWith("--from="))?.slice("--from=".length);
const from = fromArg ?? "/home/claude/research";

/** The runs, most specialised first. `file` is the research file; `doc` the run's write-up. */
const runs = [
  { id: "wealth-lending", file: "platforms/wealth-lending.json", doc: "lending-and-wealth.md" },
  { id: "fintech", file: "platforms/fintech.json", doc: "fintech-connectors.md" },
  { id: "business", file: "platforms/business.json", doc: "business-platforms.md" },
  { id: "consumer", file: "platforms/consumer.json", doc: "personal-platforms.md" },
];
const depthRank = { deep: 0, breadth: 1, brief: 2 };

/**
 * Sources added in this import, each opened on its check date. RFC 5545 is the standard the
 * record's own `url` already pointed to; the record had no source list.
 */
const addedSources = {
  "standard-ics": [
    {
      url: "https://www.rfc-editor.org/rfc/rfc5545",
      title: "RFC 5545: Internet Calendaring and Scheduling Core Object Specification (iCalendar)",
      status: "read",
      checked: "2026-11-21",
    },
  ],
};

const lists = [
  "audiences",
  "standards",
  "auth",
  "regions",
  "dataProvided",
  "alyrovaUse",
  "risks",
  "aliases",
  "weaknesses",
];
const union = (arrays) => [...new Set(arrays.flat().filter((v) => v !== null && v !== undefined))];
const isEmpty = (v) => v === null || v === undefined || (Array.isArray(v) && v.length === 0);

const records = new Map();
for (const run of runs) {
  const raw = JSON.parse(readFileSync(path.join(from, run.file), "utf8"));
  const list = Array.isArray(raw) ? raw : raw.records;
  for (const r of list) {
    const seen = records.get(r.id) ?? [];
    seen.push({ run: run.id, record: r });
    records.set(r.id, seen);
  }
}

const runOrder = (id) => runs.findIndex((r) => r.id === id);
const byRun = Object.fromEntries(runs.map((r) => [r.id, []]));
let merged = 0;

for (const [id, seen] of records) {
  // The specialist runs (wealth and lending, fintech) come first; between the broad runs
  // (business, consumer) the deeper record wins.
  const tier = (s) => Math.min(runOrder(s.run), 2);
  const ordered = [...seen].sort(
    (a, b) =>
      tier(a) - tier(b) ||
      (depthRank[a.record.depth] ?? 3) - (depthRank[b.record.depth] ?? 3) ||
      runOrder(a.run) - runOrder(b.run),
  );
  const base = ordered[0];
  const others = ordered.slice(1);
  const out = { ...base.record };
  if (others.length > 0) {
    merged += 1;
    for (const key of new Set(ordered.flatMap((s) => Object.keys(s.record)))) {
      if (key === "sources" || key === "mergeNote") continue;
      if (lists.includes(key)) {
        const u = union(ordered.map((s) => s.record[key] ?? []));
        if (u.length > 0 || key in out) out[key] = u;
      } else if (isEmpty(out[key])) {
        const other = others.find((s) => !isEmpty(s.record[key]));
        if (other) out[key] = other.record[key];
      }
    }
    const sources = new Map();
    for (const s of ordered)
      for (const src of s.record.sources) if (!sources.has(src.url)) sources.set(src.url, src);
    out.sources = [...sources.values()];
    out.checked = ordered
      .map((s) => s.record.checked)
      .sort()
      .at(-1);
    out.nextCheck = ordered.map((s) => s.record.nextCheck).sort()[0];
    const runNames = ordered.map((s) => s.run).join(", ");
    const note = `Listed by ${ordered.length} research runs (${runNames}); merged into one record on import (2026-11-21), with the ${base.run} record as the base.`;
    const earlier = union(ordered.map((s) => s.record.mergeNote ?? null));
    out.mergeNote = [...earlier, note].join(" ");
  }
  // A research run's own notes on disk are not a public source: keep the site's pages, drop those.
  out.sources = out.sources.filter((src) => !src.url.startsWith("/home/"));
  if (addedSources[id]) out.sources = [...out.sources, ...addedSources[id]];
  out.runs = [...seen].map((s) => s.run).sort((a, b) => runOrder(b) - runOrder(a));
  const notResearched =
    out.recommendation === "Research before any build decision." ||
    /not researched|was researched/i.test(out.access ?? "");
  if (out.sources.length === 0 && notResearched) out.placeholder = true;
  byRun[base.run].push(out);
}

for (const run of runs) {
  const list = byRun[run.id].sort((a, b) => a.id.localeCompare(b.id));
  const file = path.join(outDir, `${run.id}.json`);
  const body = {
    run: run.id,
    doc: run.doc,
    note: "Records whose base run is this one. A record listed by several runs is here once; its `runs` lists them all.",
    records: list,
  };
  writeFileSync(file, `${JSON.stringify(body, null, 2)}\n`);
  console.log(`${run.id}: ${list.length} records -> ${path.relative(root, file)}`);
}
console.log(`${records.size} platforms, ${merged} merged from several runs.`);
