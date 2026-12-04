# Atlas

Who keeps which record and who regulates what, by country, region and city, with the places themselves.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

National registries and regulators, regional agencies and city offices, with aliases and the matters each answers. Also the
recognised bodies that are not government (federations, standards bodies, guarantee funds), emergency numbers and help lines,
and every country and first-level region with English names. The rules for each field are in [RULES.md](RULES.md).

## Files

- `us.json`, `it.json`, `es.json`, `fr.json`, `ca.json`, `mx.json`, `nl.json`, `pt.json`, `ch.json`, `sg.json`, `hk.json`, `au.json`, `ae.json`: one file per country.
- `global.json`: bodies and standards that work across countries.
- `bodies.json`: recognised bodies that are not government authorities.
- `help-lines.json`: emergency numbers and official help lines, with gaps said plainly.
- `places.json`: every country (ISO 3166-1) and first-level region (ISO 3166-2), from Unicode CLDR release 48.
- `upstream-log.json`: what we have given back to open sources we draw from. Empty until the first.
- `CHANGELOG.md`: what changed, by version.
- `RULES.md`: the shape of each file and the rules for filling it.

Each file is checked against [schema.json](schema.json) by `pnpm validate`.

## Fields

Every file carries a `version` (`YYYY.MM.DD-N`) and a `checked` date. A country file holds `levels`, `registries` and
`regions`. A registry has an `id`, `name`, `kind`, `holds`, `url`, `verified`, `found` and `checked`. `verified: true` means we opened
that exact page on `checked`; `found: true` means weaker evidence; both false means unknown, and the address is never linked
(decision P-236). The full list is in [RULES.md](RULES.md) and `schema.json`.

## Update cadence

A daily research run checks found addresses first. An entry checked more than 180 days ago is stale and goes back on the research queue. `places.json` changes only with a new CLDR release.

How it is rebuilt: `pnpm atlas:places <dir>` rebuilds `places.json` from CLDR. `pnpm learned:merge` merges research runs into the country files, `documents/` and `processes/`. Research runs write the country files by hand and by a daily run; a person reviews each change as a pull request. The check that reads these files whole (`atlas:check`) still lives in alyrova/cloud.

## Sources

- **Official sites only.** The owner's own page for each office, registry or regulator. Government pages, mostly.
- **Unicode CLDR release 48** (<https://github.com/unicode-org/cldr/tree/release-48>) for `places.json`.
- The atlas never takes a value from an aggregator without saying so; see [RULES.md](RULES.md).

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), atlas". Upstream terms are kept and named per source:

- `places.json`: names and codes from Unicode CLDR under the Unicode License v3, with its notice in the file: [LICENSES/unicode-cldr.md](../../LICENSES/unicode-cldr.md).
- Facts from US federal pages: [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md).
- Facts and links to other publishers: [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).
