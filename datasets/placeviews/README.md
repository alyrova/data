# Place views

Canonical views of places: a tree from country to neighbourhood, and sourced facts for each place in these sections: civic, services,
providers, chains, customs, calendar, and complaints and enforcement.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>. The design is PRD 136 (requirements `PLC-`) in alyrova/cloud, and the
public methods page is at <https://alyrova.com/open/data/methods/>.

## Why a new dataset

`atlas` lists bodies and help lines by country, region and city. `places` compares US states and metros on measures. Neither has a
neighbourhood level, a ladder of who to contact, a calendar, or a per-fact record of sources and checks. Adding those to either would
change a schema that alyrova/cloud already reads. So place views are a new dataset that points at the others by id (`crosswalk`) and
never copies them. Organisations are not described here. A fact names the authority with `org_ref`, the directory id of the organisation (`us-opm`,
`us-ca-sfmta`, `co-fpl`; see PRD 133). The ids here follow the directory's id rules, but the directory dataset is not merged, so
`org_ref_status` is `pending-directory` and each id must be matched when it is.

## Files

- `places.json`: the place tree (format `alyrova-placeviews/1`). Each place has an id, a level, a parent, and a `crosswalk` to ids in other
  systems (`crosswalk_pending` lists what has not been read yet).
- `facts/<chain>.json`: sourced facts for one chain (format `alyrova-placeviews-facts/1`).
- `osm-crosswalk.odbl.json`: OpenStreetMap ids, kept apart (see below).
- `audits.json`: each release's human audit sample and error rate, and drafting notes.

## A fact

`id` (`<place>/<section>/<topic>`), `place`, `section`, `topic`, `statement` (our own words), `authority`, and for a complaint fact `issue`,
`rung` and `resolve`. A calendar fact has `event_kind` and `when`. Every fact also has:

- `sources[]`: `url`, `publisher`, `tier` (`official` or `secondary`), `status` (`read` or `found`) and `read_on`. Only `read` sources count.
- `single_source`: false only when two read sources from different owners back the fact and one is official. Otherwise true, with
  `single_source_reason`. The validator checks both ways.
- `last_read`: the oldest `read_on` among the read sources. A fact older than its section's limit (providers and chains 180 days, complaints
  270, the rest 365, calendar 400) is flagged stale on the site. It is a warning, not a failed build.
- `researched_by` and `verified_by`: the worker role and model class that researched it, and the verifier (a worker on a different model
  class, or a person's audit). `verification` is `researched`, `verified` or `disputed`. A `verified` fact needs a verifier from a different
  class, and the validator enforces it.

## What is in this release

15 places in four chains: United States, California, San Francisco, Mission District; United States, New York, New York City, Greenwich
Village; United States, Florida, Indian River County, City of Vero Beach, the barrier island; and United Kingdom, England, London, the Royal
Borough of Kensington and Chelsea. 24 facts: 9 with two independent sources and 15 single-source. None is `verified` yet: the separate verifier
has not run, so every fact shows as `researched` (one as `disputed`). Gaps are listed in `sources.md`.

## Update cadence

A slow, steady cadence. Each place is re-read at least yearly, providers and chains twice a year. Each release has a person's audit of a random
sample, and its error rate goes in `audits.json`. See PRD 136.

## Privacy

Offices, never people: no officeholder, no home data, no phone number or email address (the validator fails on both). A fact links the
office's own page instead.

## ODbL files

OpenStreetMap data is under the Open Database Licence (ODbL-1.0), which has a share-alike term. It stays in files whose names end in
`.odbl.json`, marked `"licence": "ODbL-1.0"` in `schema.json`, so the CC BY 4.0 files stay clean. Today the one file, `osm-crosswalk.odbl.json`, is
empty: no OpenStreetMap record has been read. Attribution: "Contains data from OpenStreetMap, available under the Open Database Licence."

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE). Suggested credit: "Alyrova open
data (alyrova/data), place views". Upstream terms:

- Federal pages: [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md).
- State, city, utility and other pages are facts and links only: [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).
- OpenStreetMap ids (ODbL files only): [LICENSES/openstreetmap.md](../../LICENSES/openstreetmap.md).
- Who's On First ids (planned crosswalk, none held yet): [LICENSES/whosonfirst.md](../../LICENSES/whosonfirst.md).
