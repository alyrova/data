/**
 * @purpose Check the whole repository before a change merges or a release is built: every data file
 *          against its schema, repeated ids and repeated JSON keys, a licence for every dataset and
 *          every upstream source, a current `sources.md`, and a short privacy and secrets scan.
 * @why     This repository will be public and other people build on it. A bad record, a missing
 *          licence or a stray email must fail here, not after release. `validateRepo` is a function so
 *          tests can run it on small fixtures; the command line runs it on the checkout.
 *
 * Usage: node scripts/validate.ts [root]
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import _Ajv from "ajv/dist/2020.js";
import _addFormats from "ajv-formats";
import { validateDirectory } from "./lib/directory.ts";
import { validateHelpLines } from "./lib/help-lines.ts";
import { currentBlock, dataFiles, hostsBlock } from "./lib/hosts.ts";
import { findDuplicateKeys } from "./lib/json-scan.ts";
import { validateLocalHelp } from "./lib/local-help.ts";
import { checkPlaceViews } from "./lib/placeviews.ts";

/** Node and Vite load these two CommonJS packages in different shapes: the class itself, or `{ default }`. */
const unwrap = <T>(m: T): T => ((m as unknown as { default?: T }).default ?? m) as T;
const Ajv = unwrap(_Ajv);
const addFormats = unwrap(_addFormats);

type Unique = { at: string; key: string | string[] };
type FileSpec = {
  path: string;
  def: string;
  format?: "json" | "jsonl";
  unique?: Unique[];
  /** A file under another licence than the dataset's. Only "ODbL-1.0" is allowed, and the file must end in `.odbl.json`. */
  licence?: string;
};
type DatasetSchema = {
  $id?: string;
  "x-licence"?: string;
  "x-upstream"?: string[];
  "x-files"?: FileSpec[];
  $defs?: Record<string, unknown>;
};

/**
 * Email addresses that may appear in data. Each is a company's own published sales or developer contact,
 * kept because a platform record names the way to reach that vendor. Any other address fails.
 */
export const allowedEmails = new Set([
  "info@enablebanking.com",
  "sme-integrations@orion.com",
  "ofin.contactsales@mastercard.com",
]);

const secretPatterns: [string, RegExp][] = [
  ["a private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["an AWS access key id", /\bAKIA[0-9A-Z]{16}\b/],
  ["a GitHub token", /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ["a Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ["a US social security number", /\b\d{3}-\d{2}-\d{4}\b/],
];

export type Report = { errors: string[]; warnings: string[]; datasets: number; files: number };

const readText = (p: string) => readFileSync(p, "utf8");

function parseFile(abs: string, format: "json" | "jsonl"): unknown[] | unknown {
  const text = readText(abs);
  if (format === "json") return JSON.parse(text);
  return text
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

/** Follow a simple path: `$` is the root, `records` is a property of the root. */
function at(root: unknown, where: string): unknown[] | null {
  if (where === "$") return Array.isArray(root) ? root : null;
  const v = (root as Record<string, unknown> | null)?.[where];
  return Array.isArray(v) ? v : null;
}

function keyOf(record: unknown, key: string | string[]): string {
  const r = record as Record<string, unknown>;
  return (Array.isArray(key) ? key.map((k) => String(r[k])) : [String(r[key])]).join("\u0000");
}

export function validateRepo(root: string, options: { now?: Date } = {}): Report {
  const now = options.now ?? new Date();
  const errors: string[] = [];
  const warnings: string[] = [];
  const err = (m: string) => errors.push(m);
  let fileCount = 0;

  // Root files.
  const licencePath = path.join(root, "LICENSE");
  if (!existsSync(licencePath)) err("LICENSE is missing (CC BY 4.0 for our data)");
  else if (!readText(licencePath).includes("Attribution 4.0 International"))
    err("LICENSE must be the CC BY 4.0 legal text (Attribution 4.0 International)");
  const licencesDir = path.join(root, "LICENSES");
  if (!existsSync(licencesDir)) err("LICENSES/ is missing (upstream terms, one file per source)");

  const datasetsDir = path.join(root, "datasets");
  const names = existsSync(datasetsDir)
    ? readdirSync(datasetsDir)
        .filter((n) => statSync(path.join(datasetsDir, n)).isDirectory())
        .sort()
    : [];
  if (names.length === 0) err("datasets/ holds no dataset");

  for (const name of names) {
    const dir = path.join(datasetsDir, name);
    const where = (m: string) => `datasets/${name}: ${m}`;

    for (const required of ["README.md", "schema.json", "sources.md"])
      if (!existsSync(path.join(dir, required))) err(where(`${required} is missing`));
    if (!existsSync(path.join(dir, "schema.json"))) continue;

    let schema: DatasetSchema;
    try {
      schema = JSON.parse(readText(path.join(dir, "schema.json"))) as DatasetSchema;
    } catch (e) {
      err(where(`schema.json is not valid JSON: ${(e as Error).message}`));
      continue;
    }

    // Licence presence.
    if (schema["x-licence"] !== "CC-BY-4.0") err(where('schema.json x-licence must be "CC-BY-4.0"'));
    const readme = existsSync(path.join(dir, "README.md")) ? readText(path.join(dir, "README.md")) : "";
    if (!/^##\s+Licen[cs]e\b/m.test(readme)) err(where('README.md needs a "## Licence" section'));
    if (!/CC BY 4\.0/.test(readme)) err(where("README.md must name CC BY 4.0"));
    const upstream = schema["x-upstream"] ?? [];
    if (!Array.isArray(schema["x-upstream"]))
      err(where("schema.json needs x-upstream (a list, empty if none)"));
    for (const id of upstream) {
      if (!existsSync(path.join(licencesDir, `${id}.md`)))
        err(where(`upstream "${id}" has no LICENSES/${id}.md`));
      if (!readme.includes(`LICENSES/${id}.md`)) err(where(`README.md must link LICENSES/${id}.md`));
    }

    // Schema compile.
    const ajv = new Ajv({ strict: false, allErrors: false });
    addFormats(ajv);
    try {
      ajv.addSchema(schema as object, schema.$id ?? `urn:alyrova:${name}`);
    } catch (e) {
      err(where(`schema.json does not compile: ${(e as Error).message}`));
      continue;
    }
    const id = schema.$id ?? `urn:alyrova:${name}`;
    const defs = schema.$defs ?? {};

    // Every data file is declared, and every declared file exists.
    const declared = new Map((schema["x-files"] ?? []).map((f) => [f.path, f]));
    if (declared.size === 0) err(where("schema.json x-files lists no file"));
    for (const rel of dataFiles(dir))
      if (!declared.has(rel)) err(where(`${rel} is a data file with no entry in schema.json x-files`));

    // Files under another licence (OpenStreetMap, ODbL) stay in files of their own.
    const odblFiles = [...declared.values()].filter((f) => f.licence !== undefined);
    for (const f of declared.values()) {
      if (f.licence !== undefined && f.licence !== "ODbL-1.0")
        err(where(`${f.path}: licence "${f.licence}" is not allowed; only ODbL-1.0`));
      if ((f.licence === "ODbL-1.0") !== f.path.endsWith(".odbl.json"))
        err(where(`${f.path}: a file under ODbL-1.0 must end in .odbl.json, and only those files may`));
    }
    if (odblFiles.length) {
      if (!upstream.includes("openstreetmap"))
        err(where('files under ODbL-1.0 need "openstreetmap" in x-upstream'));
      if (!/^##\s+ODbL files\b/m.test(readme)) err(where('README.md needs a "## ODbL files" section'));
    }

    for (const spec of declared.values()) {
      const abs = path.join(dir, spec.path);
      const fileWhere = (m: string) => where(`${spec.path}: ${m}`);
      if (!existsSync(abs)) {
        err(fileWhere("is listed in x-files but missing"));
        continue;
      }
      fileCount++;
      if (!(spec.def in defs)) {
        err(fileWhere(`x-files names an unknown definition "${spec.def}"`));
        continue;
      }
      const format = spec.format ?? "json";
      const text = readText(abs);

      // Repeated JSON keys, read from the raw text.
      const lines = format === "jsonl" ? text.split("\n").filter(Boolean) : [text];
      lines.forEach((line, i) => {
        for (const p of findDuplicateKeys(line))
          err(fileWhere(`repeated JSON key at ${format === "jsonl" ? `line ${i + 1} ` : ""}${p}`));
      });

      let parsed: unknown;
      try {
        parsed = parseFile(abs, format);
      } catch (e) {
        err(fileWhere(`is not valid ${format === "jsonl" ? "JSON Lines" : "JSON"}: ${(e as Error).message}`));
        continue;
      }

      // Schema check.
      const validate = ajv.getSchema(`${id}#/$defs/${spec.def}`);
      if (!validate) {
        err(fileWhere(`cannot build a validator for ${spec.def}`));
        continue;
      }
      const items = format === "jsonl" ? (parsed as unknown[]) : [parsed];
      let bad = 0;
      items.forEach((item, i) => {
        if (validate(item)) return;
        bad++;
        if (bad > 3) return;
        const first = validate.errors?.[0];
        err(
          fileWhere(
            `${format === "jsonl" ? `line ${i + 1} ` : ""}fails ${spec.def}: ${first?.instancePath || "/"} ${first?.message ?? ""}`,
          ),
        );
      });
      if (bad > 3) err(fileWhere(`${bad - 3} more records fail ${spec.def}`));

      // Repeated ids.
      for (const u of spec.unique ?? []) {
        const list = format === "jsonl" ? (parsed as unknown[]) : at(parsed, u.at);
        if (!list) {
          err(fileWhere(`x-files unique: "${u.at}" is not a list`));
          continue;
        }
        const seen = new Set<string>();
        const dupes = new Set<string>();
        for (const r of list) {
          const k = keyOf(r, u.key);
          if (seen.has(k)) dupes.add(k.split("\u0000").join("/"));
          seen.add(k);
        }
        if (dupes.size)
          err(
            fileWhere(
              `repeated ${Array.isArray(u.key) ? u.key.join("+") : u.key} in ${u.at}: ${[...dupes].slice(0, 5).join(", ")}${dupes.size > 5 ? ", ..." : ""}`,
            ),
          );
      }

      // Privacy and secrets scan, on the raw text.
      for (const m of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g))
        if (!allowedEmails.has(m[0].toLowerCase()))
          err(fileWhere(`an email address is not allowed: ${m[0]}`));
      for (const [label, re] of secretPatterns) if (re.test(text)) err(fileWhere(`looks like ${label}`));
    }

    // Place views: sources, last-read dates and who verified.
    if (name === "placeviews") checkPlaceViews(dir, now, err, (m) => warnings.push(`datasets/${name}: ${m}`));

    // sources.md has a current table of hosts.
    const sourcesPath = path.join(dir, "sources.md");
    if (existsSync(sourcesPath)) {
      const have = currentBlock(readText(sourcesPath));
      if (have === null) err(where("sources.md needs the hosts table markers (run pnpm sources:list)"));
      else if (have !== hostsBlock(dir))
        err(where("sources.md hosts table is out of date (run pnpm sources:list)"));
    }
  }

  // The directory dataset has rules a schema cannot hold: published contacts, official hosts and references.
  if (names.includes("directory")) {
    try {
      const spec = JSON.parse(readText(path.join(datasetsDir, "directory", "schema.json"))) as DatasetSchema;
      for (const e of validateDirectory(
        root,
        (spec["x-files"] ?? []).map((f) => f.path),
      ))
        err(e);
    } catch {
      // the schema problem is already reported above
    }
  }

  // The help-lines dataset has rules a schema cannot hold: published numbers, official hosts and what counts as verified.
  if (names.includes("help-lines")) {
    try {
      const spec = JSON.parse(readText(path.join(datasetsDir, "help-lines", "schema.json"))) as DatasetSchema;
      for (const e of validateHelpLines(
        root,
        (spec["x-files"] ?? []).map((f) => f.path),
      ))
        err(e);
    } catch {
      // the schema problem is already reported above
    }
  }

  // The local-help dataset has rules a schema cannot hold: the 67 counties, links to real records, published numbers and sources.
  if (names.includes("local-help")) {
    try {
      const spec = JSON.parse(readText(path.join(datasetsDir, "local-help", "schema.json"))) as DatasetSchema;
      for (const e of validateLocalHelp(
        root,
        (spec["x-files"] ?? []).map((f) => f.path),
      ))
        err(e);
    } catch {
      // the schema problem is already reported above
    }
  }

  // Every file in LICENSES/ is used by some dataset, so nothing is left to rot.
  if (existsSync(licencesDir)) {
    const used = new Set<string>();
    for (const name of names) {
      try {
        const s = JSON.parse(readText(path.join(datasetsDir, name, "schema.json"))) as DatasetSchema;
        for (const id of s["x-upstream"] ?? []) used.add(`${id}.md`);
      } catch {
        // already reported above
      }
    }
    for (const f of readdirSync(licencesDir))
      if (f !== "README.md" && f.endsWith(".md") && !used.has(f))
        err(`LICENSES/${f} is not used by any dataset`);
  }

  return { errors, warnings, datasets: names.length, files: fileCount };
}

function main() {
  const root = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
  const report = validateRepo(root);
  if (report.errors.length) {
    for (const e of report.errors) console.error(`error: ${e}`);
    console.error(`\n${report.errors.length} problem(s) in ${report.datasets} dataset(s).`);
    process.exit(1);
  }
  for (const w of report.warnings) console.warn(`warning: ${w}`);
  console.log(`ok: ${report.datasets} datasets, ${report.files} data files`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
