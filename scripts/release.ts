/**
 * @purpose Build the release files locally: `dist/alyrova-data-<version>.tar.gz` and `dist/manifest.json`.
 *          The manifest lists every file with its SHA-256 and size, and the tarball's own SHA-256 and size.
 * @why     alyrova/cloud pins one tagged release by SHA-256 (`data.pin.json`) and checks it before it
 *          reads a byte. The archive is deterministic, so the same checkout gives the same hash. This
 *          script never publishes anything: a person makes the GitHub release.
 *
 * Usage: node scripts/release.ts [--out=dist]
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sha256 } from "./lib/hash.ts";
import { type Entry, makeTarGz } from "./lib/tar.ts";
import { validateRepo } from "./validate.ts";

export type Manifest = {
  name: "alyrova-data";
  version: string;
  licence: "CC-BY-4.0";
  tarball: { name: string; sha256: string; size: number };
  files: { path: string; sha256: string; size: number }[];
};

/** CalVer: year, month, then a counter that starts at 0 each month. */
export const calver = /^\d{4}\.(0[1-9]|1[0-2])\.\d+$/;

function* walk(dir: string): Generator<string> {
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else yield full;
  }
}

/** The files that ship: every dataset file, the licence and the upstream terms. */
export function releaseFiles(root: string): string[] {
  const out: string[] = ["LICENSE"];
  for (const dir of ["LICENSES", "datasets"])
    for (const f of walk(path.join(root, dir))) out.push(path.relative(root, f).split(path.sep).join("/"));
  return out.sort();
}

export function buildRelease(
  root: string,
  outDir: string,
  options: { skipValidate?: boolean } = {},
): Manifest {
  const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { version?: string };
  const version = pkg.version ?? "";
  if (!calver.test(version)) throw new Error(`package.json version "${version}" is not CalVer (YYYY.MM.N)`);
  if (!options.skipValidate) {
    const report = validateRepo(root);
    if (report.errors.length)
      throw new Error(`validate fails, no release built:\n${report.errors.join("\n")}`);
  }

  const entries: Entry[] = [];
  const files: Manifest["files"] = [];
  for (const rel of releaseFiles(root)) {
    const data = new Uint8Array(readFileSync(path.join(root, rel)));
    entries.push({ path: rel, data });
    files.push({ path: rel, sha256: sha256(data), size: data.length });
  }
  const tarball = makeTarGz(entries);
  const name = `alyrova-data-${version}.tar.gz`;
  const manifest: Manifest = {
    name: "alyrova-data",
    version,
    licence: "CC-BY-4.0",
    tarball: { name, sha256: sha256(tarball), size: tarball.length },
    files,
  };
  mkdirSync(outDir, { recursive: true });
  writeFileSync(path.join(outDir, name), tarball);
  writeFileSync(path.join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}

function main() {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
  const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "dist";
  const manifest = buildRelease(root, path.resolve(root, out));
  console.log(`${manifest.tarball.name}  ${manifest.tarball.size} bytes`);
  console.log(`sha256 ${manifest.tarball.sha256}`);
  console.log(`${manifest.files.length} files listed in ${path.join(out, "manifest.json")}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
