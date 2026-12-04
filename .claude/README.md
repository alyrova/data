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

A hook is a backstop for a rule with no exceptions. It matches the command text, so a very unusual command can slip past; the deny rules and the reviewer cover that. Needs `jq`.

| Script                | When                    | What it does                                                                                     |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------------------ |
| `block-git-stash.sh`  | Bash                    | Blocks `git stash`.                                                                              |
| `block-secrets.sh`    | Bash, Read, Edit, Write | Blocks `.env*`, key files and `secrets/`. `.env.example` is allowed.                             |
| `stop-verify.sh`      | Stop                    | Runs `pnpm validate` when `datasets/`, `LICENSES/`, `LICENSE` or `scripts/` changed. Exit 2 blocks the end of the turn. |

## Agents

| Agent         | Model  | Effort | Job                                                                                                  |
| ------------- | ------ | ------ | ---------------------------------------------------------------------------------------------------- |
| `pr-builder`  | Sonnet | medium | Build one briefed change in its own worktree and open one small PR. Never a release.                 |
| `test-author` | Sonnet | medium | Write the failing tests from the brief first, in its own worktree. Files under `tests/` only.        |
| `reviewer`    | Sonnet | high   | Read-only review against the brief, `AGENTS.md`, the privacy gate and the licence rules. Opus at R2. |
| `test-runner` | Haiku  | low    | Run the checks you name; return only failures.                                                       |

Every agent ends with the same `HANDOFF` block. Skills: `verify` runs the checks for what changed.

## Models and budget

Sonnet by default. Opus only to review risky pull requests and for design calls. Haiku for lookups. At most 3 agents at once. Stop starting agents near 70% of the daily plan limit, and stop work near 80%. Review `/usage` once a week, and clear the context between unrelated tasks.
