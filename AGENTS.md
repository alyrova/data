# Working in this repository

Alyrova open data: the datasets behind `alyrova.com/open/data`. The website and control plane are in `alyrova/cloud`, which reads a
pinned, tagged release of this repository. README.md says how to use the data; CONTRIBUTING.md says how to send a change.

## Facts

- This repository is public. Our own work is CC BY 4.0 (`LICENSE`).
- A release is a tagged GitHub release with `alyrova-data-<version>.tar.gz` and `manifest.json`. `alyrova/cloud` pins the version
  and the tarball's SHA-256 (`data.pin.json`). The version is CalVer (`YYYY.MM.N`) in `package.json`.
- Node 26 and pnpm 12, pinned in `mise.toml`, `.nvmrc`, `package.json` `engines` and `packageManager`. Change them together, and
  in `alyrova/cloud` and `alyrova/alyrova` too.

## Commands

- `pnpm alyrova` (`scripts/cli.ts`, citty): `check`, `test <file>`, `data validate|sources|import <name>|release`, `build`. The same verbs as alyrova/alyrova and alyrova/cloud. It builds a release locally and never publishes one.
- `pnpm validate` (schemas, ids, JSON keys, licences, hosts tables, email and secret scan), `pnpm lint` (Biome), `pnpm check`
  (types), `pnpm test`. One test file: `pnpm exec vitest run tests/<file>`.
- `pnpm sources:list` regenerates the hosts table in each `sources.md` after a change to links.
- `pnpm release` builds the tarball locally into `dist/`. Never upload it.
- Before you push: the `verify` skill. It also holds the privacy and licence review checklist.

## Hard rules

- **Privacy gate.** No real person, family member, trust or private entity. No home address, phone number, email address,
  account number or travel plan. Published business contacts only when the validator lists them. When in doubt, leave the record
  out and ask. Never move anything that names a founder's family, a trust or a private entity.
- **Licences.** Every dataset names its upstream sources in `schema.json` (`x-upstream`), and each has a file in `LICENSES/` with
  the owner's own words on its terms. Read the owner's page before you add a source. A source we did not read the terms of is
  "link only": facts and a link, no copied text.
- **Schemas.** Every data file is listed in its dataset's `schema.json` (`x-files`) and must pass `pnpm validate`. A new field is a
  schema change in the same pull request. Ids are unique where `x-files` says so. No repeated JSON key.
- **Every dataset has** `README.md` (what it is, fields, cadence, sources, licence), `schema.json` and `sources.md`.
- **Releases.** A person creates the release; an agent never does. Never change a published tarball: make a new version.
- **No secrets.** No keys, tokens, `.env` files or credentials, in any file. The validator scans for common shapes.
- **Annotate config files** with `@purpose` and `@why` at the top, where the format allows comments.
- **Review depth follows risk.** R0 docs, comments, config with no runtime effect: `verify` only. R1 ordinary data or code with
  tests: `code-reviewer`. R2 a new upstream source or dataset, a licence change, the release builder, a new dependency, anything
  near the privacy gate: `code-reviewer` on Opus, and a person reads the diff. R3 a release, a visibility change or a signing
  change: R2, and the founder decides.
- **One concern per pull request.** About 400 changed lines at most, with a decision log and "not run" plus a reason for any
  skipped check.
- **Never:** `git stash`, force-push, read `.env*`, create a GitHub release, change the repository's visibility, merge without the
  person's yes.
- **Writing:** plain words, short sentences.

## Skills and agents

The plugins `alyrova-engineering` and `alyrova-business` (marketplace `alyrova`, in `alyrova/alyrova` under `plugins/`) are
enabled in `.claude/settings.json`. Their skills hold the best practice; this file holds only the rules.

| Need                                     | Use                                                                    | Where                    |
| ---------------------------------------- | ---------------------------------------------------------------------- | ------------------------ |
| Scripts, schemas, TypeScript             | `alyrova-engineering:web-engineering`                                  | plugin                   |
| Secrets, supply chain                    | `alyrova-engineering:security`                                         | plugin                   |
| Licences, terms, privacy law             | `alyrova-business:legal`                                               | plugin                   |
| Dataset READMEs and public text          | `alyrova-business:content`                                             | plugin                   |
| Log a lesson, weekly skills review       | `alyrova-engineering:improve-skills`                                   | plugin                   |
| Review a diff                            | agent `alyrova-engineering:code-reviewer` (Sonnet; Opus at R2)         | plugin                   |
| Review a risky change                    | agent `alyrova-engineering:security-auditor` (Opus)                    | plugin                   |
| Read a source's terms, answer a question | agent `alyrova-engineering:researcher` (Sonnet; Haiku for lookups)     | plugin                   |
| Write or run tests in a worktree         | agent `alyrova-engineering:test-writer` (Sonnet)                       | plugin                   |
| Checks, privacy and licence review       | `verify`                                                               | `.claude/skills/verify/` |

Every agent ends with one `HANDOFF` block. Put its `Lessons` lines in the skill's `LEARNINGS.md` in `alyrova/alyrova`.

Models: Sonnet by default, Opus for risky reviews and design calls, Haiku for lookups. At most 3 agents at once. Spawn no new agent
near 70% of the daily plan limit; stop near 80%. Hooks and permissions stay in `.claude/settings.json`: a plugin agent cannot carry
its own. A Stop hook runs `pnpm validate`; a turn cannot end while it fails. See `.claude/README.md`.

## Where things live

| What                               | Where                                             |
| ---------------------------------- | ------------------------------------------------- |
| One dataset                        | `datasets/<name>/`                                |
| Its schema, sources and licence    | `schema.json`, `sources.md`, `README.md` beside it |
| Terms of each outside source       | `LICENSES/<id>.md`                                |
| Validator and release builder      | `scripts/validate.ts`, `scripts/release.ts`       |
| Rebuild scripts (import, merge)    | `scripts/build/`                                  |
| Tests                              | `tests/`                                          |
| Agent setup                        | `.claude/`                                        |
