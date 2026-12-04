---
name: verify
description: Run the checks for what changed in this repository: validate, Biome, tsc, and the tests. Use before every commit and before opening a pull request. Never publishes a release.
---

# Verify what changed

The repository is small, so the checks are the same for every change. Run all of them.

## Steps

1. List what changed: `git status --porcelain` and `git diff --name-only origin/main...HEAD`.
2. **Validate**: `pnpm validate`. It checks every data file against its schema, repeated ids and JSON keys, the licence of every
   dataset and every upstream source, the hosts table in each `sources.md`, and a scan for emails and secrets.
   - If the hosts table is out of date, run `pnpm sources:list` and commit the result.
3. **Biome**: `pnpm lint`. Fix with `pnpm lint:fix`. Biome does not touch `datasets/` or `LICENSES/`.
4. **Types**: `pnpm check`.
5. **Tests**: `pnpm test`.
6. **Release dry run**, only when `datasets/`, `LICENSES/`, `LICENSE` or `scripts/release.ts` changed: `pnpm release`. It writes
   `dist/` (ignored by Git) and prints the tarball's SHA-256. Do not upload it. A person makes the GitHub release.

## Privacy gate

For a new or changed record, check by eye what a script cannot: no real person, family, home address, account number or private
entity. If in doubt, leave the record out and ask. See `AGENTS.md`.

## Never

- `git stash`, force-push, reading `.env*`, creating a GitHub release, changing the repository's visibility.

## Report

For each command: the command and the last 20 lines of its output. Write "not run" for anything skipped, with the reason.
Put this in the pull request.
