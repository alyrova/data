# Sources

Reference values from outside sources, proposed Wikidata ids, and the cross-check of those sources against the atlas.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

Values from the World Factbook (last edition), Natural Earth and Wikidata, kept as dated, hashed snapshots beside the atlas and never
written into it. Every difference between the atlas and an outside source becomes a row for the research run to settle on the official
page. The rules are in [RULES.md](RULES.md).

## Files

- `factbook.json`, `factbook.jsonl`: the Factbook snapshot (head and records).
- `natural-earth.json`: codes, names and ids from Natural Earth 5.1.2.
- `wikidata.json`: the recorded query and every attempt. No entity yet.
- `qid-proposals.json`, `qid-proposals.jsonl`: proposed Wikidata ids for atlas places. Proposed only.
- `crosscheck.json`: the field by field comparison.
- `queue.json`: the differences the research run should settle, with a priority and the values side by side.
- `RULES.md`: the rules.

Each file is checked against [schema.json](schema.json) by `pnpm validate`.

## Fields

Each snapshot starts with a `meta` block: `id`, `title`, `officialUrl`, `officialStatus`, `retrievedFrom`, `retrievedOn`, `fromMirror`, `licence`, `licenceUrl`, `contentSha256` and `records`. Records follow in the file, or in the JSON Lines file it names.

## Update cadence

On demand. The Factbook ended on 4 February 2026, so its snapshot will not change. Natural Earth is pinned to release 5.1.2.

How it is rebuilt: `pnpm sources:import` fetches the sources and writes every file. `--check` rebuilds the cross-check with no network. `--wikidata` also runs the recorded query.

## Sources

- The World Factbook (CIA), read from the `factbook/factbook.json` copy because the CIA's own pages have ended.
- Natural Earth, release 5.1.2.
- Wikidata (query recorded, not yet run successfully).

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), sources". Upstream terms are kept and named per source:

- [LICENSES/cia-world-factbook.md](../../LICENSES/cia-world-factbook.md): public domain, as a US Government work and under the CIA site policy. Credit: CIA World Factbook.
- [LICENSES/natural-earth.md](../../LICENSES/natural-earth.md): public domain.
- [LICENSES/wikidata.md](../../LICENSES/wikidata.md): CC0 1.0.
