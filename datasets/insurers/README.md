# Insurers

Insurers and how to start a claim with each, the regulators that take complaints, and the public programs a claim can go through.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

For each insurer: the official claim page, phone, app and deadlines. Also the state regulators that take complaints and the public
programs (the National Flood Insurance Program, the California Earthquake Authority, state FAIR plans, France's CatNat, Spain's CCS). The insurers come from the NAIC's 2025 top 25 by premium. A claim page, phone or app is marked
`verified` only if we opened that exact page.

## Files

- `us-insurers.json`: insurers and their claim channels.
- `regulators.json`: regulators and complaint pages.
- `programs.json`: public programs.

Each file is checked against [schema.json](schema.json) by `pnpm validate`.

## Fields

Each file has `kind`, `note` and `records`. An insurer has an `id`, `name`, `parentGroup`, `ids` (such as NAIC group), `lines`, `claims` (page, start URL, phones, hours, each with `verified`) and `sources`. See `schema.json`.

## Update cadence

Claim addresses and phones are stale after 90 days, because a dead claim link hurts most on the worst day. Each record also carries `checked` and `nextCheck`.

How it is rebuilt: Written by research runs from each insurer's site and each regulator's site. The freshness check (`insurers:check`) lives in alyrova/cloud. A person reviews each change as a pull request.

## Sources

- The NAIC's 2025 property and casualty market share report, for the list of insurers and group codes.
- Each insurer's own site; each regulator's own site.

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), insurers". Upstream terms are kept and named per source:

- Regulators and federal programs: [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md) (federal) and facts and links for the states.
- Insurers and the NAIC: facts and links only, [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md). Phone numbers are published claims lines.
