<!--
@purpose What is in `.claude/`: the agents, skills, hooks and settings that make our Claude rules run as code.
@why     `settings.json` is JSON and cannot hold comments, so its purpose is written here. Rules that must
         never bend are enforced by hooks and deny rules, not by advice in AGENTS.md.
-->

# `.claude/`

Agent setup for this repository. `AGENTS.md` at the root holds the rules; these files enforce or speed up parts of them. Each hook script has its own `@purpose` and `@why` header. This repository is public, so nothing here may hold a secret or a real person's data.

## Settings

`settings.json`:

- `permissions.allow` is safe read and check commands, so background agents do not stall on prompts.
- `permissions.deny` blocks reading `.env*`, `git stash`, force pushes, `git reset --hard`, `gh release create` and `gh repo edit`.
- `env` limits agents: at most 3 at once, and no agent starts another.
- Machine-only choices go in `.claude/settings.local.json`, which Git ignores.

## Hooks

A hook is a backstop for a rule with no exceptions. It matches the command text, so a very unusual command can slip past; the deny rules and the review cover that. Needs `jq`.

| Script                | When                    | What it does                                                                                     |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------------------ |
| `block-git-stash.sh`  | Bash                    | Blocks `git stash`.                                                                              |
| `block-secrets.sh`    | Bash, Read, Edit, Write | Blocks `.env*`, key files and `secrets/`. `.env.example` is allowed.                             |
| `stop-verify.sh`      | Stop                    | Runs `pnpm validate` when `datasets/`, `LICENSES/`, `LICENSE` or `scripts/` changed. Exit 2 blocks the end of the turn. |

## Plugins and agents

`settings.json` enables the shared marketplace `alyrova` (the `alyrova/alyrova` repository, `plugins/`) and its two plugins,
`alyrova-engineering` and `alyrova-business` (D-76). This folder keeps only what belongs to this repository: the hooks, the
settings and the `verify` skill, which holds the privacy gate and licence review checklist.

The agents come from the plugins: `code-reviewer`, `security-auditor`, `researcher` and `test-writer` (in `alyrova-engineering`),
and `business-reviewer` (in `alyrova-business`). A plugin agent cannot carry hooks or permissions, so those stay in
`settings.json`. Every agent ends with the same `HANDOFF` block.

## Models and budget

Sonnet by default. Opus only to review risky pull requests and for design calls. Haiku for lookups. At most 3 agents at once. Stop starting agents near 70% of the daily plan limit, and stop work near 80%. Review `/usage` once a week, and clear the context between unrelated tasks.
