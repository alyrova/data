import { rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { hostsBlock } from "../scripts/lib/hosts.ts";
import { findDuplicateKeys } from "../scripts/lib/json-scan.ts";
import { validateRepo } from "../scripts/validate.ts";
import { data, makeRepo, readme, schema, write } from "./fixture.ts";

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const made: string[] = [];
const fresh = () => {
  const root = makeRepo();
  made.push(root);
  return root;
};
afterEach(() => {
  for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true });
});

describe("the real repository", () => {
  it("passes validate", () => {
    const report = validateRepo(repo);
    expect(report.errors).toEqual([]);
    expect(report.datasets).toBeGreaterThanOrEqual(9);
  });
});

describe("the fixture", () => {
  it("passes", () => {
    expect(validateRepo(fresh()).errors).toEqual([]);
  });

  it("fails a record that breaks the schema", () => {
    const root = fresh();
    write(root, "datasets/demo/data.json", { ...data, records: [{ id: "a" }] });
    const { errors } = validateRepo(root);
    expect(errors.join("\n")).toMatch(/data\.json: fails Demo/);
  });

  it("fails a bad version string", () => {
    const root = fresh();
    write(root, "datasets/demo/data.json", { ...data, version: "next week" });
    expect(validateRepo(root).errors.join("\n")).toMatch(/fails Demo/);
  });

  it("fails a repeated id", () => {
    const root = fresh();
    write(root, "datasets/demo/data.json", {
      ...data,
      records: [...data.records, { id: "a", url: "https://example.test/again" }],
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/repeated id in records: a/);
  });

  it("fails a repeated JSON key, which JSON.parse would hide", () => {
    const root = fresh();
    write(
      root,
      "datasets/demo/data.json",
      '{"version":"2026.12.01-1","records":[{"id":"a","id":"b","url":"https://example.test/a"}]}',
    );
    expect(validateRepo(root).errors.join("\n")).toMatch(/repeated JSON key at \$\.records\[0\]\.id/);
  });

  it("fails a data file the schema does not list", () => {
    const root = fresh();
    write(root, "datasets/demo/extra.json", { hello: "world" });
    expect(validateRepo(root).errors.join("\n")).toMatch(/extra\.json is a data file with no entry/);
  });

  it("fails a listed file that is missing", () => {
    const root = fresh();
    write(root, "datasets/demo/schema.json", {
      ...schema,
      "x-files": [...schema["x-files"], { path: "gone.json", def: "Demo" }],
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/gone\.json: is listed in x-files but missing/);
  });

  it("fails when a dataset README has no licence section or names no CC BY 4.0", () => {
    const root = fresh();
    write(root, "datasets/demo/README.md", "# Demo\n\nSome words.\n");
    const text = validateRepo(root).errors.join("\n");
    expect(text).toMatch(/needs a "## Licence" section/);
    expect(text).toMatch(/must name CC BY 4\.0/);
    expect(text).toMatch(/must link LICENSES\/example-source\.md/);
  });

  it("fails an upstream source with no file in LICENSES/, and a LICENSES file nobody uses", () => {
    const root = fresh();
    write(root, "datasets/demo/schema.json", { ...schema, "x-upstream": ["example-source", "nobody"] });
    write(root, "LICENSES/orphan.md", "# Orphan\n");
    const text = validateRepo(root).errors.join("\n");
    expect(text).toMatch(/upstream "nobody" has no LICENSES\/nobody\.md/);
    expect(text).toMatch(/LICENSES\/orphan\.md is not used by any dataset/);
  });

  it("fails a missing or wrong LICENSE", () => {
    const root = fresh();
    write(root, "LICENSE", "All rights reserved\n");
    expect(validateRepo(root).errors.join("\n")).toMatch(/LICENSE must be the CC BY 4\.0 legal text/);
  });

  it("fails a schema that does not declare CC-BY-4.0", () => {
    const root = fresh();
    write(root, "datasets/demo/schema.json", { ...schema, "x-licence": "MIT" });
    expect(validateRepo(root).errors.join("\n")).toMatch(/x-licence must be "CC-BY-4\.0"/);
  });

  it("fails a sources.md table that is out of date", () => {
    const root = fresh();
    write(root, "datasets/demo/data.json", {
      ...data,
      records: [...data.records, { id: "c", url: "https://new-host.test/c" }],
    });
    expect(validateRepo(root).errors.join("\n")).toMatch(/sources\.md hosts table is out of date/);
    write(root, "datasets/demo/sources.md", `# Sources\n\n${hostsBlock(path.join(root, "datasets/demo"))}\n`);
    expect(validateRepo(root).errors).toEqual([]);
  });

  it("fails an email address that is not on the allow list, and a secret", () => {
    const root = fresh();
    write(root, "datasets/demo/data.json", {
      ...data,
      records: [
        { id: "a", url: "https://example.test/a", note: "write to someone@example.test" },
        { id: "b", url: "https://example.test/b", note: "-----BEGIN PRIVATE KEY-----" },
      ],
    });
    write(root, "datasets/demo/sources.md", `# Sources\n\n${hostsBlock(path.join(root, "datasets/demo"))}\n`);
    const text = validateRepo(root).errors.join("\n");
    expect(text).toMatch(/an email address is not allowed: someone@example\.test/);
    expect(text).toMatch(/looks like a private key block/);
  });

  it("allows the vendor contact addresses on the list", () => {
    const root = fresh();
    write(root, "datasets/demo/data.json", {
      ...data,
      records: [{ id: "a", url: "https://example.test/a", note: "info@enablebanking.com" }],
    });
    write(root, "datasets/demo/sources.md", `# Sources\n\n${hostsBlock(path.join(root, "datasets/demo"))}\n`);
    expect(validateRepo(root).errors).toEqual([]);
  });

  it("checks JSON Lines files line by line, with composite keys", () => {
    const root = fresh();
    write(root, "datasets/demo/schema.json", {
      ...schema,
      "x-files": [
        ...schema["x-files"],
        { path: "rows.jsonl", def: "Row", format: "jsonl", unique: [{ at: "$", key: ["kind", "id"] }] },
      ],
      $defs: { ...schema.$defs, Row: { type: "object", required: ["kind", "id"] } },
    });
    write(
      root,
      "datasets/demo/rows.jsonl",
      '{"kind":"a","id":"1"}\n{"kind":"b","id":"1"}\n{"kind":"a","id":"1"}\n',
    );
    write(root, "datasets/demo/sources.md", `# Sources\n\n${hostsBlock(path.join(root, "datasets/demo"))}\n`);
    expect(validateRepo(root).errors.join("\n")).toMatch(/repeated kind\+id in \$: a\/1/);
  });

  it("keeps the readme fixture honest", () => {
    expect(readme).toContain("CC BY 4.0");
  });
});

describe("findDuplicateKeys", () => {
  it("finds a repeated key at any depth and ignores the same key in different objects", () => {
    expect(findDuplicateKeys('{"a":1,"b":{"c":1,"c":2},"d":[{"a":1},{"a":2}]}')).toEqual(["$.b.c"]);
  });
  it("reads keys and strings with escapes and brackets inside", () => {
    expect(findDuplicateKeys('{"a\\"b":"{x:1,x:2}","c":["[","]"],"d":1}')).toEqual([]);
  });
});
