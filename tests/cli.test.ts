import { describe, expect, it } from "vitest";
import { plan } from "../scripts/cli.ts";

const cmds = (argv: string[]) => {
  const p = plan(argv);
  if ("error" in p) throw new Error(p.error);
  return p.steps.map((s) => [s.cmd, ...s.args].join(" "));
};

describe("alyrova plan", () => {
  it("checks all five parts in order, or the ones named", () => {
    expect(cmds(["check"])).toEqual([
      "pnpm validate",
      "pnpm lint",
      "pnpm check",
      "pnpm test",
      "pnpm sources:list",
    ]);
    expect(cmds(["check", "validate", "types"])).toEqual(["pnpm validate", "pnpm check"]);
    expect(plan(["check", "nope"])).toHaveProperty("error");
  });

  it("runs one test file", () => {
    expect(cmds(["test", "tests/benefits.test.ts"])).toEqual(["pnpm exec vitest run tests/benefits.test.ts"]);
    expect(plan(["test"])).toHaveProperty("error");
  });

  it("validates before it builds a release, and never publishes", () => {
    expect(cmds(["data", "release"])).toEqual(["pnpm validate", "pnpm release"]);
    expect(cmds(["build"])).toEqual(cmds(["data", "release"]));
    expect(cmds(["build"]).join(" ")).not.toContain("gh ");
  });

  it("runs a named import, and refuses an unknown one", () => {
    expect(cmds(["data", "import", "places"])).toEqual(["pnpm places:import"]);
    expect(plan(["data", "import", "nope"])).toHaveProperty("error");
    expect(plan(["frobnicate"])).toHaveProperty("error");
  });
});
