# Documents

The documents a government issues, what each proves, who issues it and how its number is checked.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

Passports, identity cards, licences and certificates, by country, with what each proves and who issues it. Issuers are atlas authorities,
named by id. Nothing about any person's document: only the type, the rule and the page.

## Files

- `authorities.json`: issuers of government documents in countries the atlas does not cover yet. Each id is stable; when a country joins the atlas, its authorities move there with the same id.
- `countries/<code>.json`: one file per country.
- `CHANGELOG.md`: what changed.

Each file is checked against [schema.json](schema.json) by `pnpm validate`.

## Fields

A country file has `country`, `name`, `checked` and `documents`. A document type names its `issuer` by atlas id, what it proves, its number format and how the number is checked, with a source and a check date. See `schema.json` for every field.

## Update cadence

An entry checked more than 180 days ago is stale and goes back on the research queue.

How it is rebuilt: Written by hand and by research runs. `pnpm learned:merge` adds new authorities and document types from a run's learned file. A person reviews each change as a pull request.

## Sources

- The issuer's own pages. Nothing about any person's document.

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), documents". Upstream terms are kept and named per source:

- Facts from US federal pages: [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md).
- Other issuers: facts and links only, [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).
