# Platforms

Platforms a person, a company or a family office might connect: what each offers, how we can reach it and what it costs to integrate.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

One record per platform, from four research runs: consumer, business, fintech, and wealth and lending. Each record says what the platform
offers (`dataProvided`), how it connects (`apiReference`, `auth`, `access`, `sandbox`), what it costs (`pricing`), Alyrova's plan for it (`alyrovaUse`, `vision`, `buildPhase`) and its sources. Each source says `read`
(opened that day) or `found` (a search result only).

## Files

- `consumer.json`, `business.json`, `fintech.json`, `wealth-lending.json`: one file per run.

Each file is checked against [schema.json](schema.json) by `pnpm validate`.

## Fields

Each file has `run`, `doc`, `note` and `records`. See `schema.json` for the record fields. `alyrovaUse` is our own plan for a platform: a design note, not data about any customer.

## Update cadence

A record is stale 180 days after its as-of date. A stale record, or one with no sources, fails the freshness check in alyrova/cloud unless it is marked later or not researched.

How it is rebuilt: `pnpm platforms:import --from=<dir>` joins the research runs, one record per platform. The freshness check (`platforms:check`) lives in alyrova/cloud.

## Sources

- The vendors' own pages first: developer docs, pricing pages and help pages. See [sources.md](sources.md) for the hosts.

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), platforms". Upstream terms are kept and named per source:

- Vendor pages are linked, not copied: [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md). Vendor names and trademarks belong to their owners. Three records name a vendor's published sales or developer contact address; the validator allows exactly those.
