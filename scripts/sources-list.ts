/**
 * @purpose Rewrite the hosts table in each dataset's `sources.md` from the data.
 * @why     The table lists every web host a dataset links to, with a count. It is made from the files, so
 *          it stays true. `validate` fails when it is out of date.
 *
 * Usage: node scripts/sources-list.ts
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { currentBlock, hostsBlock, hostsEnd, hostsStart } from "./lib/hosts.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "datasets");
for (const name of readdirSync(root).sort()) {
  const dir = path.join(root, name);
  const file = path.join(dir, "sources.md");
  const block = hostsBlock(dir);
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  const old = currentBlock(text);
  const next = old ? text.replace(old, block) : `${text.trimEnd()}\n\n## Hosts we link to\n\n${block}\n`;
  if (next !== text) writeFileSync(file, next);
  console.log(
    `${name}: ${old === block ? "current" : "updated"}${next.includes(hostsStart) && next.includes(hostsEnd) ? "" : " (markers missing)"}`,
  );
}
