import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { sha256 } from "../scripts/lib/hash.ts";
import { makeTarGz } from "../scripts/lib/tar.ts";
import { buildRelease, calver, releaseFiles } from "../scripts/release.ts";
import { data, makeRepo, write } from "./fixture.ts";

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dirs: string[] = [];
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), "alyrova-release-"));
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("calver", () => {
  it("takes year, month and a counter", () => {
    expect(calver.test("2026.12.0")).toBe(true);
    expect(calver.test("2027.01.12")).toBe(true);
    expect(calver.test("2026.13.0")).toBe(false);
    expect(calver.test("1.2.3")).toBe(false);
    expect(calver.test("2026.12")).toBe(false);
  });
});

describe("buildRelease on a fixture", () => {
  it("writes a tarball and a manifest that agree with each other", () => {
    const root = makeRepo("2026.12.0");
    dirs.push(root);
    const out = tmp();
    const manifest = buildRelease(root, out);

    expect(manifest.version).toBe("2026.12.0");
    expect(manifest.licence).toBe("CC-BY-4.0");
    expect(manifest.tarball.name).toBe("alyrova-data-2026.12.0.tar.gz");

    const tarball = readFileSync(path.join(out, manifest.tarball.name));
    expect(sha256(tarball)).toBe(manifest.tarball.sha256);
    expect(tarball.length).toBe(manifest.tarball.size);

    const onDisk = JSON.parse(readFileSync(path.join(out, "manifest.json"), "utf8"));
    expect(onDisk).toEqual(manifest);

    // Every listed file has the SHA-256 and size of the file in the repository.
    expect(manifest.files.map((f) => f.path)).toEqual(releaseFiles(root));
    for (const f of manifest.files) {
      const bytes = readFileSync(path.join(root, f.path));
      expect(f.sha256, f.path).toBe(sha256(bytes));
      expect(f.size, f.path).toBe(bytes.length);
    }
    expect(manifest.files.map((f) => f.path)).toContain("datasets/demo/data.json");
    expect(manifest.files.map((f) => f.path)).toContain("LICENSE");
    expect(manifest.files.map((f) => f.path)).toContain("LICENSES/example-source.md");
  });

  it("makes a real tar archive that holds the same bytes", () => {
    const root = makeRepo();
    dirs.push(root);
    const out = tmp();
    const manifest = buildRelease(root, out);
    const archive = path.join(out, manifest.tarball.name);
    const names = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" }).split("\n").filter(Boolean);
    expect(names).toEqual(manifest.files.map((f) => f.path));
    const extracted = execFileSync("tar", ["-xzOf", archive, "datasets/demo/data.json"], {
      encoding: "utf8",
    });
    expect(JSON.parse(extracted)).toEqual(data);
  });

  it("is deterministic: a second build gives the same bytes", () => {
    const root = makeRepo();
    dirs.push(root);
    const a = buildRelease(root, tmp());
    const b = buildRelease(root, tmp());
    expect(b.tarball.sha256).toBe(a.tarball.sha256);
  });

  it("changes the hash when one byte of data changes", () => {
    const root = makeRepo();
    dirs.push(root);
    const a = buildRelease(root, tmp());
    write(root, "datasets/demo/data.json", { ...data, version: "2026.12.02-1" });
    write(
      root,
      "datasets/demo/sources.md",
      readFileSync(path.join(root, "datasets/demo/sources.md"), "utf8"),
    );
    const b = buildRelease(root, tmp());
    expect(b.tarball.sha256).not.toBe(a.tarball.sha256);
  });

  it("refuses a version that is not CalVer", () => {
    const root = makeRepo("1.2.3");
    dirs.push(root);
    expect(() => buildRelease(root, tmp())).toThrow(/not CalVer/);
  });

  it("refuses to build when validate fails, and builds nothing", () => {
    const root = makeRepo();
    dirs.push(root);
    write(root, "datasets/demo/data.json", { ...data, records: [{ id: "a" }] });
    const out = tmp();
    expect(() => buildRelease(root, out)).toThrow(/validate fails/);
    expect(() => readFileSync(path.join(out, "manifest.json"))).toThrow();
  });
});

describe("the tar writer", () => {
  it("gives the same bytes whatever the order of the entries", () => {
    const e = (p: string, s: string) => ({ path: p, data: new TextEncoder().encode(s) });
    const a = makeTarGz([e("b.txt", "2"), e("a.txt", "1")]);
    const b = makeTarGz([e("a.txt", "1"), e("b.txt", "2")]);
    expect(sha256(a)).toBe(sha256(b));
  });

  it("splits a long path into prefix and name, and refuses one that cannot fit", () => {
    const dir = tmp();
    const long = `${"d".repeat(60)}/${"e".repeat(60)}/file.json`;
    const file = path.join(dir, "x.tar.gz");
    writeFileSync(file, makeTarGz([{ path: long, data: new TextEncoder().encode("{}") }]));
    expect(execFileSync("tar", ["-tzf", file], { encoding: "utf8" }).trim()).toBe(long);
    expect(() => makeTarGz([{ path: "x".repeat(300), data: new Uint8Array() }])).toThrow(/too long/);
  });
});

describe("the real repository", () => {
  it("builds the package.json version from datasets, the licence and the upstream terms", () => {
    const out = tmp();
    const manifest = buildRelease(repo, out);
    const { version } = JSON.parse(readFileSync(path.join(repo, "package.json"), "utf8")) as {
      version: string;
    };
    expect(manifest.version).toBe(version);
    const paths = manifest.files.map((f) => f.path);
    expect(paths).toContain("LICENSE");
    expect(paths).toContain("LICENSES/natural-earth.md");
    expect(paths).toContain("datasets/atlas/us.json");
    expect(
      paths.every((p) => p === "LICENSE" || p.startsWith("LICENSES/") || p.startsWith("datasets/")),
    ).toBe(true);
    expect(manifest.tarball.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
