# Processes

How things are done with an authority, as research runs learned them.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

Steps built on a shared foundation (step kinds, identity proof, signature level, legalisation, delivery proof, time, money, language,
representation, appeal), with what each country and authority adds. `layers.json` holds the country and authority layers: what each adds to the foundation, with the source it was read on. A block with no value there reads as "not researched yet". Authority keys are atlas ids.

## Files

- `learned.json`: the processes, merged from research runs.
- `layers.json`: the layers a country or authority adds.

Each file is checked against [schema.json](schema.json) by `pnpm validate`.

## Fields

A process has an `id`, `name`, `country`, `jurisdiction`, `authority`, `entities`, `steps`, `documents` and `produces`. Each value keeps the page it was read or found on (`status`: `read` or `found`). Nothing is filled in by guess.

## Update cadence

With each research run.

How it is rebuilt: `pnpm learned:merge --from=<dir>` merges each run's learned file. Authorities are matched to the atlas first, documents to the catalogue.

## Sources

- The authority's own pages, each kept with the process that used it.

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), processes". Upstream terms are kept and named per source:

- Facts from US federal pages: [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md).
- Other authorities: facts and links only, [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).
