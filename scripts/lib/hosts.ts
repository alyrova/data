/**
 * @purpose List the web hosts a dataset links to, with a count, as a Markdown table.
 * @why     `sources.md` must show where a dataset reads from. The table is made from the data, so it
 *          cannot drift, and the validator fails when `sources.md` holds an old copy.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export const hostsStart = "<!-- hosts:start -->";
export const hostsEnd = "<!-- hosts:end -->";

function* walk(dir: string): Generator<string> {
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else yield full;
  }
}

/** Every data file (`.json`, `.jsonl`, `.geojson`) in a dataset, except its schema. */
export function dataFiles(datasetDir: string): string[] {
  return [...walk(datasetDir)]
    .filter((f) => /\.(jsonl?|geojson)$/.test(f) && path.basename(f) !== "schema.json")
    .map((f) => path.relative(datasetDir, f).split(path.sep).join("/"));
}

export function hostCounts(datasetDir: string): [string, number][] {
  const counts = new Map<string, number>();
  for (const rel of dataFiles(datasetDir)) {
    const text = readFileSync(path.join(datasetDir, rel), "utf8");
    for (const m of text.matchAll(/https?:\/\/([A-Za-z0-9.-]+)/g)) {
      const host = (m[1] as string)
        .toLowerCase()
        .replace(/^www\./, "")
        .replace(/\.$/, "");
      counts.set(host, (counts.get(host) ?? 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** The generated block, markers included. */
export function hostsBlock(datasetDir: string): string {
  const rows = hostCounts(datasetDir);
  const lines = [
    hostsStart,
    "",
    "| Host | Links |",
    "| ---- | ----: |",
    ...rows.map(([h, n]) => `| ${h} | ${n} |`),
    "",
    hostsEnd,
  ];
  return lines.join("\n");
}

/** Pull the generated block out of a `sources.md` text, or null when the markers are missing. */
export function currentBlock(text: string): string | null {
  const a = text.indexOf(hostsStart);
  const b = text.indexOf(hostsEnd);
  if (a < 0 || b < a) return null;
  return text.slice(a, b + hostsEnd.length);
}
