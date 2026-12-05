# Alyrova open data

The datasets behind [alyrova.com/open/data](https://alyrova.com/open/data/): who keeps which record and who regulates what, where
to be based, what life stages cost, how to start an insurance claim, and more. Every record names its source and the day we read
it. Plain JSON, with a schema, a README, a list of sources and a licence for each dataset.

Our own data is under [CC BY 4.0](LICENSE). Outside sources keep their own terms, set out in [LICENSES/](LICENSES/README.md).
This is not advice.

## The datasets

Sizes are for version 2026.12.2. Each folder has `README.md` (what it is, fields, how often it changes, sources, licence),
`schema.json` (JSON Schema) and `sources.md`.

| Dataset | What it holds | Size | Licence notes |
| ------- | ------------- | ---: | ------------- |
| [atlas](datasets/atlas/) | Registries, regulators and agencies by country, region and city; recognised bodies; help lines; every country and region | 1.6 MB | Unicode CLDR for `places.json` |
| [benefits](datasets/benefits/) | US public benefits: 44 federal programs and where to apply in each state (partial) | 549 KB | US federal facts; link only |
| [companies](datasets/companies/) | Rewards programs and their terms, facts only | 36 KB | Link only |
| [costs](datasets/costs/) | What life stages cost by place; what cloud services cost | 181 KB | Five foreign statistics offices, with credit lines |
| [directory](datasets/directory/) | Organisations and the channels to reach them: phone, post, web, representatives, automated access | 230 KB | US federal facts; link only |
| [documents](datasets/documents/) | Government document types, issuers and checks, by country | 440 KB | US federal facts; link only |
| [help-lines](datasets/help-lines/) | Crisis and help lines: 24 national lines in the United States, and the emergency number and crisis line of 40 countries | 153 KB | US federal facts; link only |
| [insurers](datasets/insurers/) | Insurers, claim channels, regulators, public programs | 228 KB | Link only |
| [local-help](datasets/local-help/) | Where to find local help, county by county, starting with Florida: food, legal aid, 211, shelter, domestic violence and disaster help | 233 KB | Florida agency and operator pages, link only |
| [places](datasets/places/) | US states and metros compared on tax, law, cost, risk and travel, with map outlines | 1.7 MB | Census outlines; US government facts |
| [placeviews](datasets/placeviews/) | Canonical views of places from country to neighbourhood: civic, providers, calendar, and who to contact about a ticket or complaint, each fact with sources and a last-read date | 0.1 MB | US government and local pages (link only); OpenStreetMap kept apart |
| [platforms](datasets/platforms/) | Platforms a person, company or family office might connect | 952 KB | Link only |
| [processes](datasets/processes/) | How things are done with an authority | 166 KB | US federal facts; link only |
| [sources](datasets/sources/) | World Factbook, Natural Earth and Wikidata snapshots and the cross-check | 2.8 MB | Public domain; public domain; CC0 |

## Use the data

Take a release. Each release has a tarball and a manifest:

```sh
curl -LO https://github.com/alyrova/data/releases/download/v2026.12.2/alyrova-data-2026.12.2.tar.gz
curl -LO https://github.com/alyrova/data/releases/download/v2026.12.2/manifest.json
shasum -a 256 alyrova-data-2026.12.2.tar.gz   # must equal tarball.sha256 in manifest.json
mkdir data && tar -xzf alyrova-data-2026.12.2.tar.gz -C data
```

`manifest.json` lists every file with its SHA-256 and size, and the tarball's own SHA-256. The archive holds `datasets/`, `LICENSE`
and `LICENSES/`, so the licence travels with the data. A release is never changed after it is published. If you build on it, pin the
version and check the hash, as [alyrova/cloud](https://github.com/alyrova/cloud) does.

Every data file is JSON, JSON Lines (`.jsonl`) or GeoJSON. Validate one with any JSON Schema (2020-12) tool and the dataset's
`schema.json`: the file's entry in `x-files` names the definition to use.

### Credit

"Alyrova open data (alyrova/data), [dataset name], CC BY 4.0." Keep the credit lines that a source asks for. Those are in
`LICENSES/`.

## Versions

Versions are CalVer: `YYYY.MM.N`. The first is `2026.12.0`. Each dataset also carries its own `version` or `checked` dates in its
files, so you can see how fresh a record is.

## Work on it

Node 26 and pnpm 12 (`mise install` reads `mise.toml`).

```sh
pnpm install
pnpm validate    # schemas, repeated ids and keys, licences, hosts tables, privacy and secrets scan
pnpm lint        # Biome (code only)
pnpm check       # TypeScript
pnpm test        # Vitest
pnpm release     # builds dist/alyrova-data-<version>.tar.gz and dist/manifest.json, locally
```

The scripts that rebuild data from research runs and outside sources are in [scripts/build/](scripts/build/): `atlas:places`,
`places:import`, `places:geo`, `platforms:import`, `learned:merge` and `sources:import`. See [AGENTS.md](AGENTS.md) for the rules and
[CONTRIBUTING.md](CONTRIBUTING.md) for how to send a change.

## Where the data is used

The site at [alyrova.com](https://alyrova.com) reads a pinned release (`data.pin.json` in alyrova/cloud). It checks the SHA-256
before it uses a file. The research checks that read the data whole (`atlas:check`, `insurers:check`, `platforms:check`) are in
alyrova/cloud.

## Licence

[CC BY 4.0](LICENSE) for our own data. Upstream terms: [LICENSES/](LICENSES/README.md). Names and trademarks belong to their owners.
