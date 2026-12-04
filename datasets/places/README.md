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

- Official pages first: state agencies, the Census Bureau, BEA, FEMA, the FAA and CMS. An aggregator only as a fallback, and its note says so.
- **Open question:** about one value in five names the Tax Foundation as its source. See [LICENSES/tax-foundation.md](../../LICENSES/tax-foundation.md).

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), places". Upstream terms are kept and named per source:

- **Tax Foundation values are under CC BY-NC 4.0 and need a decision before this repository goes public:** [LICENSES/tax-foundation.md](../../LICENSES/tax-foundation.md).
- Map outlines: [LICENSES/us-census-boundaries.md](../../LICENSES/us-census-boundaries.md).
- Federal facts: [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md).
- Other aggregators and publishers: facts and links only, [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).
