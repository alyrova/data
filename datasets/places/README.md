# Places

Where to be based: every US state, DC and 25 metro areas compared on tax, legal rules, cost, risk, travel and health.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

One sourced value per place and criterion. A value that is not null has a source URL, a status (`read` or `found`) and a check date. Null means
unknown and is never scored or turned into a guess. `geo/` holds the simplified state outlines and metro points used for the map.

## Files

- `us.json`: places and their values (format `alyrova-places/1`).
- `criteria.json`: the criteria we compare on, with freshness rules.
- `geo/us.json`: simplified state shapes and metro points.
- `geo/us-regions.geojson`: the same regions as GeoJSON, for the interactive map. Alaska's far islands are moved west of 180 degrees so the state draws in one piece.
- `geo/us-points.json`: recorded metro points, each with a source and a check date.

Each file is checked against [schema.json](schema.json) by `pnpm validate`.

## Fields

`us.json` has `format`, `country`, `name`, `version`, `runs`, `places` and `values`. A place has an `id` (ISO 3166-2 for a region, `msa-<CBSA code>` for a metro), a `country`, a `level`, a `parent` and a `name`. `values` maps a place id to its criteria, and each value has `value`, `unit`, `asOf`, `note`, a `source` (`url`, `publisher`, `status` of `read` or `found`, `checked`), `checked`, `checkedBy` and `nextCheck`. See `schema.json` and the zod rules in alyrova/cloud.

## Update cadence

Each value has a next check from its criterion: tax rates yearly, fees every six months, rules every year. An overdue value is a warning, never a failed build.

How it is rebuilt: `pnpm places:import` joins research runs into `us.json` and adds only the check fields. `pnpm places:geo` rebuilds `geo/` from the Census cartographic files through us-atlas.

## Sources

- Official pages first: state agencies, the Census Bureau, the IRS, BEA, FEMA, the FAA and CMS. An aggregator only as a fallback, and its note says so.
- **Tax values come from government pages only.** Version 2026.12.0 replaced every value taken from the Tax Foundation (decision D-73). State sales
  tax rates come from the IRS Instructions for Schedule A (2025). Income, corporate and death tax values come from state pages or state legislative
  reports. Each value names its page and the day we read it.
- **Gaps.** Where we have not yet read a government page, the value is null with a note. Null means unknown and is never scored.
- **Dropped measures.** Three measures are gone from this release because no government source we could read gives them for every state:
  `sales_tax_avg_local_rate` (combined local sales tax rates are compiled only by private groups), `property_tax_effective_rate` (the Census
  Bureau's American Community Survey has the inputs, but its API could not be reached for this release) and `capital_gains` (no national
  government table; each state sets its own rules). Use each state's own page for these.

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), places". Upstream terms are kept and named per source:

- Tax rates and rules: federal pages are in [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md). State and legislature pages are
  facts and links only, in [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md). No Tax Foundation value remains.
- Map outlines: [LICENSES/us-census-boundaries.md](../../LICENSES/us-census-boundaries.md).
- Federal facts: [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md).
- Other aggregators and publishers: facts and links only, [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).
