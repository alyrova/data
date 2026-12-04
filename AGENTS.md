# Working in this repository

Alyrova open data: the datasets behind `alyrova.com/open/data`. The website and control plane are in `alyrova/cloud`, which reads a
pinned, tagged release of this repository. README.md says how to use the data; CONTRIBUTING.md says how to send a change.

## Rules

- **Privacy gate.** This repository is public. No real person, family member, trust or private entity. No home address, phone number,
  email address, account number or travel plan. Published business contacts are allowed only when the validator lists them. When in
  doubt, leave the record out and ask. Never move anything that names a founder's family, a trust or a private entity.
- **Licences.** Our own work is CC BY 4.0 (`LICENSE`). Every dataset names its upstream sources in `schema.json` (`x-upstream`), and
  each has a file in `LICENSES/` with the owner's own words on its terms. Read the owner's page before you add a source. A source
  we did not read the terms of is "link only": facts and a link, no copied text.
- **Schemas.** Every data file is listed in its dataset's `schema.json` (`x-files`) and must pass `pnpm validate`. A new field is a
  schema change in the same pull request. Ids are unique where `x-files` says so. No repeated JSON key.
- **Every dataset has** `README.md` (what it is, fields, cadence, sources, licence), `schema.json` and `sources.md`. Run
  `pnpm sources:list` after a change to links; the hosts table is generated.
- **Pins and releases.** A release is a tagged GitHub release with `alyrova-data-<version>.tar.gz` and `manifest.json`. `alyrova/cloud`
  pins the version and the tarball's SHA-256 (`data.pin.json`). The version is CalVer (`YYYY.MM.N`) in `package.json`. Build locally
  with `pnpm release`. A person creates the release; an agent never does. Never change a published tarball: make a new version.
- **No secrets.** No keys, tokens, `.env` files or credentials, in any file. The validator scans for common shapes.
- **Toolchain.** Node 26 and pnpm 12, pinned in `mise.toml`, `.nvmrc`, `package.json` `engines` and `packageManager`. Change them
  together, and in `alyrova/cloud` and `alyrova/alyrova` too.
- **Before you push:** run the `verify` skill: `pnpm validate`, `pnpm lint`, `pnpm check`, `pnpm test`.
- **Annotate config files** with `@purpose` and `@why` at the top, where the format allows comments.
- **Never:** `git stash`, force-push, read `.env*`, create a GitHub release, change the repository's visibility.
- **Writing:** plain words, short sentences.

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
