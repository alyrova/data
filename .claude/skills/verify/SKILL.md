---
name: verify
description: "Run the checks for what changed in this repository: validate, Biome, tsc, and the tests. Use before every commit and before opening a pull request. Never publishes a release."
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

One test file: `pnpm exec vitest run tests/<file>`.

## Privacy gate and licences

`pnpm validate` cannot see everything. Read every new or changed record and source by eye. This is the main review for this
repository; `code-reviewer` and a person read it the same way.

- **Privacy:** no real person, family member, trust or private entity. No home address, phone number, email address, account
  number or travel plan. A published business contact only when the validator lists it. If in doubt, leave the record out and
  ask. Never move anything that names a founder's family, a trust or a private entity.
- **Licences:** every new upstream source is named in the dataset's `schema.json` (`x-upstream`) and has a file in `LICENSES/`
  with the owner's own words on its terms, from a page someone read. A source we did not read is "link only": facts and a link,
  no copied text.
- **Schemas:** a new field is a schema change in the same pull request. Every data file is in `x-files`. Ids are unique where
  `x-files` says so. No repeated JSON key.
- **Datasets:** each has `README.md`, `schema.json` and `sources.md`. After a change to links, `pnpm sources:list` regenerated the
  hosts table.
- **Releases:** a published tarball never changes; a new version is made instead. The pull request creates no release.
- **Pins and config:** Node and pnpm agree in `mise.toml`, `.nvmrc` and `package.json`. A config file has `@purpose` and `@why`
  where the format allows comments. No secret and no `.env*`.

## Never

- `git stash`, force-push, reading `.env*`, creating a GitHub release, changing the repository's visibility.

## Report

For each command: the command and the last 20 lines of its output. Write "not run" for anything skipped, with the reason.
Put this in the pull request.
