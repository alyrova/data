# Imported sources: reference values, Wikidata ids and the cross-check

> **Where this came from.** These rules were written in alyrova/cloud (D-73 moved the data here). Paths such as `src/content/...` and
> commands such as `atlas:check` name code that still lives in that repository: the site, the finder and the research checks.
> `datasets/` here is what was `src/content/` there. Build scripts are in `scripts/build/`.

Values from outside sources, kept beside the atlas and never written into it. Each file
says where it came from, when, under which licence, and the sha256 of its records. The
design is in doc 35, data standards and design (in alyrova/cloud).
The page is `/open/data/sources/`.

## Files

| File                    | What it is                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `factbook.json(l)`      | The World Factbook's last edition, 260 entities, the government fields we use. From a copy: see below                    |
| `natural-earth.json`    | Natural Earth 5.1.2: ISO, FIPS 10-4 and Wikidata ids for countries and first-level regions, and GeoNames ids for regions |
| `wikidata.json`         | The Wikidata query we run, and every attempt to run it. Empty until a run reaches Wikidata                               |
| `qid-proposals.json(l)` | A proposed Wikidata id for every country, region and atlas authority, with how it was matched and how sure we are        |
| `crosscheck.json`       | Field by field: the atlas against the Factbook and Natural Earth. Agree, differ or gap                                   |
| `queue.json`            | Every difference, as a row for the daily research run                                                                    |

The two big ones are split: a small `.json` header (source, licence, dates, hash) and a `.jsonl`
file with one record per line (JSON Lines), so each stays readable and diffable.

## Rules

- **Never edit a snapshot by hand.** Re-run the import. `--check` fails if a snapshot no longer
  matches its recorded hash.
- **Nothing here changes the atlas.** A difference goes to the queue. A person opens the official
  page and settles it, and the atlas records that page as its source.
- **A proposed id is not an accepted id.** Strong means the code and the name both match. Weak
  means the code matches and the name does not. None means no source had one. All need review.
- **Only clear licences.** Public domain and CC0 here. Nothing from ODbL or share-alike sources.

## The World Factbook has ended

The CIA's page, dated 4 February 2026, says the Factbook "has sunset", and every Factbook
address, its archives included, now shows that notice. No official edition is published. We
read the last edition from `factbook/factbook.json`, a copy of the cia.gov country profiles in
the CIA's own JSON format that refreshed weekly until the shutdown. Its newest facts are from
December 2025. Every value is marked as from that copy. The Factbook is a US Government work,
so it has no copyright (17 U.S.C. 105). The CIA's site policy says the same for cia.gov:
"Unless a copyright is indicated, information on our website is in the public domain" (read
4 December 2026 at <https://www.cia.gov/site-policies>). The CIA asks only that it be cited as the source.

## Run it

From the root of this repository (Node needs `NODE_USE_ENV_PROXY=1` behind a proxy):

```sh
node scripts/build/sources-import.mjs              # fetch both sources, write every file
node scripts/build/sources-import.mjs --check      # no network: verify hashes, rebuild the check
node scripts/build/sources-import.mjs --wikidata   # also run the Wikidata query
```

## The hook for the research run

`queue.json` rows have the same `place`, `name`, `topic` and `status` keys as `nextBatch()` in
`../atlas-check.ts`, with `status: "disagreement"` and the three values side by side.
`atlas-check.mjs --next=N` passes them to `nextBatch()`, which puts high-priority rows after
found addresses and before stale entries (SD-7). Low-priority rows stay in the report only.
