/**
 * @purpose `alyrova`: the one command for this repository: checks, one test, and the data work
 *          (validate, the hosts tables, imports, and the local release build).
 * @why     The same verbs as alyrova/alyrova and alyrova/cloud (decision 31). citty gives every
 *          verb its own `--help`; `plan` stays a plain function, tested alone. A release is
 *          only built here, never published: a person creates the GitHub release.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { defineCommand, runMain } from "citty";

export type Step = { cmd: string; args: string[] };
export type Plan = { steps: Step[] } | { error: string };

const pnpm = (...args: string[]): Step => ({ cmd: "pnpm", args });

const CHECKS: Record<string, Step[]> = {
  validate: [pnpm("validate")],
  lint: [pnpm("lint")],
  types: [pnpm("check")],
  test: [pnpm("test")],
  sources: [pnpm("sources:list")],
};

/** The rebuild scripts in scripts/build/, by short name. */
const IMPORTS: Record<string, string> = {
  "atlas-places": "atlas:places",
  places: "places:import",
  "places-geo": "places:geo",
  platforms: "platforms:import",
  learned: "learned:merge",
  sources: "sources:import",
};

/** The verbs, as `alyrova --help` lists them. */
export const verbs: Record<string, string> = {
  check: "[validate lint types test sources]: no part means all five, in that order",
  test: "<file> [vitest options]: one test file, for example tests/benefits.test.ts",
  data: "validate | sources | import <name> | release: the datasets and the local release build",
  build: "the release tarball and manifest in dist/, locally (same as data release)",
};

/** Turns arguments into a plan. Pure: it runs nothing. */
export function plan(argv: string[]): Plan {
  const [group, sub, ...rest] = argv.filter((a) => a !== "--dry-run");
  switch (group) {
    case "check": {
      const names = sub ? [sub, ...rest] : Object.keys(CHECKS);
      const steps: Step[] = [];
      for (const n of names) {
        const s = CHECKS[n];
        if (!s) return { error: `Unknown check "${n}". Choose from: ${Object.keys(CHECKS).join(", ")}.` };
        steps.push(...s);
      }
      return { steps };
    }
    case "test":
      if (!sub) return { error: "test needs a file: alyrova test tests/benefits.test.ts" };
      return { steps: [pnpm("exec", "vitest", "run", sub, ...rest)] };
    case "data":
      if (sub === "validate") return { steps: [pnpm("validate")] };
      if (sub === "sources") return { steps: [pnpm("sources:list")] };
      if (sub === "release") return { steps: [pnpm("validate"), pnpm("release")] };
      if (sub === "import") {
        const script = rest[0] ? IMPORTS[rest[0]] : undefined;
        if (!script) return { error: `data import takes one of: ${Object.keys(IMPORTS).join(", ")}.` };
        return { steps: [pnpm(script, ...rest.slice(1))] };
      }
      return { error: "data takes validate, sources, import <name> or release." };
    case "build":
      return { steps: [pnpm("validate"), pnpm("release")] };
    default:
      return { error: group ? `Unknown command "${group}".` : "No command." };
  }
}

const root = fileURLToPath(new URL("..", import.meta.url));

/** Runs one verb's plan, step by step. Returns the exit code. `--dry-run` prints and runs nothing. */
export function execute(argv: string[]): number {
  const p = plan(argv);
  if ("error" in p) {
    console.error(`${p.error} (alyrova ${argv[0] ?? ""} --help)`);
    return 2;
  }
  const dry = argv.includes("--dry-run");
  for (const step of p.steps) {
    console.log(`$ ${[step.cmd, ...step.args].join(" ")}`);
    if (dry) continue;
    const r = spawnSync(step.cmd, step.args, { cwd: root, stdio: "inherit" });
    if (r.status !== 0) return r.status ?? 1;
  }
  return 0;
}

export const cli = defineCommand({
  meta: { name: "alyrova", description: "Alyrova open data. Every verb takes --dry-run." },
  subCommands: Object.fromEntries(
    Object.entries(verbs).map(([name, description]) => [
      name,
      defineCommand({
        meta: { name, description },
        args: { "dry-run": { type: "boolean", description: "Print what would run, and run nothing" } },
        run: ({ rawArgs }) => {
          process.exitCode = execute([name, ...rawArgs]);
        },
      }),
    ]),
  ),
});

if (import.meta.main) await runMain(cli);
