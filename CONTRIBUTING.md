# Contributing

Thank you for helping. This repository holds open data under CC BY 4.0. A small, careful change is better than a large one.

## What you can send

- A correction to a record, with the page that shows the right value and the day you read it.
- A new record, with its source. Use the owner's own page. Say whether you opened that page (`read`) or only saw it in a search
  result (`found`).
- A new dataset. Open an issue first, because it needs a schema, a README, a sources file and a licence check.
- A fix to a script or a test.

## How

1. Fork, and make a branch.
2. Change the data or the code. Keep to the shape in the dataset's `schema.json` and its README.
3. Run the checks (see the `verify` skill in `.claude/skills/verify/SKILL.md`):

   ```sh
   pnpm install
   pnpm validate
   pnpm lint
   pnpm check
   pnpm test
   ```

   If you changed links, run `pnpm sources:list` and commit the new table in `sources.md`.
4. Open a pull request. Say what changed, why, and where you read it.

## What we will not take

- Anything about a real person, a family, a trust or a private company. No home addresses, phone numbers, email addresses or
  account numbers. A company's published sales or developer contact is the only exception, and it is listed in the validator.
- Text, tables or graphics copied from another site. Write the fact in your own words and link the page.
- Data from a source whose terms forbid reuse. Read the owner's terms and add a file to `LICENSES/` when you add a source.
- Secrets of any kind.

## Licence of your change

By sending a change you agree that it is under [CC BY 4.0](LICENSE), the same as the rest of our own data. Upstream terms stay with
their owners: see [LICENSES/](LICENSES/README.md).

## Versions and releases

Versions are CalVer: `YYYY.MM.N`, set in `package.json`. Only a maintainer bumps it and makes the GitHub release. `alyrova/cloud`
pins one release by its SHA-256, so we never change a published file.

## Owners and removal

If you own a source we link to and want a record changed or removed, open an issue, or email help@alyrova.com, with the dataset, the
record id and what you would like. We act on it.

## Reporting a privacy or security problem

Do not open a public issue for personal data or a secret that got into a file. Email help@alyrova.com and put "privacy" or "security" in the subject.
