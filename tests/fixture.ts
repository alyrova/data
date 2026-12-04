/**
 * @purpose Build a small, valid copy of the repository layout in a temporary folder.
 * @why     The tests for `validate` and `release` must break one thing at a time, so each starts from a
 *          repository that passes and changes one file.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { hostsBlock } from "../scripts/lib/hosts.ts";

export const schema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://example.test/demo.json",
  "x-licence": "CC-BY-4.0",
  "x-upstream": ["example-source"],
  "x-files": [{ path: "data.json", def: "Demo", unique: [{ at: "records", key: "id" }] }],
  $defs: {
    Demo: {
      type: "object",
      required: ["version", "records"],
      properties: {
        version: { type: "string", pattern: "^\\d{4}\\.\\d{2}\\.\\d{2}-\\d+$" },
        records: {
          type: "array",
          items: {
            type: "object",
            required: ["id", "url"],
            properties: { id: { type: "string" }, url: { type: "string", format: "uri" } },
          },
        },
      },
    },
  },
};

export const data = {
  version: "2026.12.01-1",
  records: [
    { id: "a", url: "https://example.test/a" },
    { id: "b", url: "https://example.org/b" },
  ],
};

export const readme = `# Demo

## Licence

CC BY 4.0. Upstream: [LICENSES/example-source.md](../../LICENSES/example-source.md).
`;

export function write(root: string, rel: string, content: string | object) {
  const file = path.join(root, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`);
}

/** A repository that passes `validate`. Returns its root. */
export function makeRepo(version = "2026.12.0"): string {
  const root = mkdtempSync(path.join(tmpdir(), "alyrova-data-"));
  write(root, "package.json", { name: "fixture", version });
  write(root, "LICENSE", "Attribution 4.0 International\n");
  write(root, "LICENSES/example-source.md", "# Example source\n");
  write(root, "datasets/demo/schema.json", schema);
  write(root, "datasets/demo/data.json", data);
  write(root, "datasets/demo/README.md", readme);
  write(root, "datasets/demo/sources.md", `# Sources\n\n${hostsBlock(path.join(root, "datasets/demo"))}\n`);
  return root;
}
