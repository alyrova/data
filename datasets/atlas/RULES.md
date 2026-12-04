# The open atlas: places, agencies and registries

> **Where this came from.** These rules were written in alyrova/cloud (D-73 moved the data here). Paths such as `src/content/...` and
> commands such as `atlas:check` name code that still lives in that repository: the site, the finder and the research checks.
> `datasets/` here is what was `src/content/` there. Build scripts are in `scripts/build/`.

An open, living record of how life is run in each place: who keeps which record, and where
to go. Other software may use it. Every entry names its source and the date it was checked.

## Files

- `global.json`: bodies and standards that work across countries.
- One file per country: `us`, `it`, `es`, `fr`, `ca`, `mx`, `nl`, `pt`, `ch`, `sg`, `hk`, `au`, `ae`.
- `bodies.json`: recognised bodies. Not government authorities (see below).
- `help-lines.json`: emergency numbers and official help lines for harm to a person or a
  child, per country, with the page each came from. `gaps` says where none is verified (CZ-33).
- `places.json`: every country (ISO 3166-1) and first-level region (ISO 3166-2), with
  English names, generated from Unicode CLDR release 48 by `pnpm atlas:places` (`scripts/build/atlas-places.mjs`).
  CLDR is under the Unicode License v3; the file carries its notice. Regenerate it only for
  a new CLDR release. The script decodes CLDR's XML entities; names hold plain text, and the
  validator rejects an entity such as `&amp;` in any name.
- `CHANGELOG.md`: what changed in the data, by version. Every file has a `version`. Served at
  `/open/data/files/atlas-changelog.md`.
- `upstream-log.json`: every contribution we make back to an open source we draw from (P-253).
  Empty until the first one. Served at `/open/data/files/upstream-log.json`.

The finder, the research queue and the validator are in `src/content/finder.ts` and
`src/content/atlas-check.ts`. Run `pnpm --filter @alyrova/web atlas:check` before you open a
pull request. Known companies, such as rewards programs, are in `../companies/`.

## Shape of a country file

```json
{
  "country": "us",
  "name": "United States",
  "localName": "United States",
  "region": "americas",
  "languages": ["en"],
  "checked": "2026-11-19",
  "levels": [
    { "level": "national", "localName": "Federal", "holds": ["passports", "Social Security numbers"] },
    { "level": "region", "localName": "State", "holds": ["birth certificates", "driving licences"] },
    { "level": "county", "localName": "County", "holds": ["property records"] },
    { "level": "city", "localName": "City or town", "holds": ["water and trash service"] }
  ],
  "registries": [
    {
      "id": "us-ssa",
      "name": "Social Security Administration",
      "localName": "Social Security Administration",
      "kind": "identity",
      "holds": "Social Security numbers and earnings records",
      "url": "https://www.ssa.gov/",
      "verified": true,
      "found": false,
      "checked": "2026-11-19"
    }
  ],
  "regions": [
    {
      "code": "US-CA",
      "name": "California",
      "kind": "state",
      "capital": "Sacramento",
      "portal": "https://www.ca.gov/",
      "agencies": [
        {
          "role": "vital-records",
          "name": "California Department of Public Health, Vital Records",
          "url": "https://...",
          "verified": false,
          "found": true
        }
      ],
      "requirements": [
        {
          "activity": "boat",
          "agency": "California Department of Motor Vehicles (registration)",
          "url": "https://...",
          "verified": true,
          "found": false,
          "summary": "One plain sentence on how the process works here, or null.",
          "status": "researched",
          "checked": "2026-11-20"
        }
      ],
      "status": "summary"
    }
  ]
}
```

## Rules

- `kind` of a registry is one of `registryKinds` in `src/content/atlas.ts`: `identity`,
  `civil`, `tax`, `health`, `vote`, `drive`, `post`, `company`, `money`, `work`, `property`,
  `standard`, `portal`, `wildlife`, `public-safety`, `aviation`, `maritime`, `securities`,
  `insurance`, `real-estate`, `profession`, `courts`, `law`, `data-protection`,
  `competition`, `consumer`, `telecoms`, `energy`, `local`, `education`.
- `role` of a regional or city agency is one of `agencyRoles`: `vital-records`, `driving`,
  `elections`, `companies`, `tax`, `health`, `portal`, `wildlife`, `boating`,
  `public-safety`, `identity`, `courts`, `property`, `real-estate`, `insurance`,
  `securities`, `professions`, `local`, `local-tax`, `housing`, `banking`, `labour`, `consumer`,
  `utilities`, `childcare`.
- `capital` is a name, or `null` where nobody has looked yet.
- `eu` on a country file says whether it is a European Union member state.
- `code` is the ISO 3166-2 code.
- `url` must be the body's own official site. If you are not sure of a URL, set it to `null`.
- Every address is in exactly one of three states (decision P-236):
  - **Checked:** `verified: true, found: false`. You opened that exact page on the `checked`
    date and it says what we record.
  - **Found:** `verified: false, found: true`. Weaker evidence only: the URL in a search
    result, a page on the same host in a search result, or a listing in an official
    directory (such as USA.gov). The site links it with the label "Found, not yet checked",
    and the daily research run checks it first.
  - **Unknown:** both `false`. `url` may be `null`. The site never links it.
- `verified` and `found` are never both `true`. A checked or found address needs a `url`.
- `aliases` (optional) lists other names people use, such as "le fisc" for the DGFiP. The
  Academy links these names to the address, marked "not yet checked" while it is found.
- `matters` (optional) lists the finder matters a registry answers. When present it replaces
  the matters of its `kind`.
- `id` is stable. Other files, such as the document catalogue, refer to authorities by it.
  Never reuse or rename an id.
- `status` of a region is `summary` (name, capital, portal and main agencies), `outline`
  (name and capital only) or `full` (down to counties and cities).
- No private people. No private companies unless they are the record keeper by law
  (say so in `holds`).
- A region is one row per ISO 3166-2 code. Counties and cities come later, under the region.

## Requirements

A requirement says what a person or a company must do in a region to do one thing, and with
which office. It is a pointer to the authority, not advice. It is also operating data: an AI
worker reads it to prepare an action for a person to approve. So a wrong entry is a defect.

- `requirements` is a list on a region. Leave it out, or leave an activity out, until
  someone has looked. A missing activity means "not started".
- `activity` is one of `atlasActivities` in `src/content/requirements.ts`: `drive`, `vote`,
  `register-vehicle`, `birth-record`, `form-company`, `state-tax`, `boat`, `fish`, `hunt`,
  `own-firearm`, `carry-concealed`, `professional-licence`, `fly`, `register-aircraft`,
  `fly-drone`, `paraglide`, `dive`, `sail`, `climb`. One entry per activity per region. The
  Academy checklist and state pages show the first twelve until the Academy has words for
  the rest. The list grows by decision.
- A country file may carry its own `requirements` list for activities one national office
  handles (flying, drones). These have an optional `authority`, the id of a registry in the
  same file. Where we found no licensing office at all, `agency` says so plainly.
- `agency` is the name of the office that handles it. Where two offices share the work, name
  both and say which does what.
- `url` is the most specific page of that office's own site that we have seen, or `null`.
  `verified` and `found` follow the rule above, on the entry's own `checked` date.
- `summary` is one or two plain sentences on how the process works there, in our own words,
  taken only from the office's own page. `null` if nobody has read the page.
- `status` is `researched` (a summary read on the office's own page on the `checked` date,
  and an address that is checked or found) or `outline` (the office is named; the process
  has not been read). A researched entry whose address is only found goes first on the
  research queue until the page is opened.
- A region counts as researched only when every activity on the list is researched.
- No fee, age or deadline unless it was read on the office's page on the `checked` date.
- Firearms (`own-firearm`, `carry-concealed`): lawful licensing only. Say who the authority
  is and what its own page says about how a licence is issued, or that none is required.
  Never anything on getting a firearm outside the legal process, changing a firearm, or
  getting round a safeguard. Each entry carries a `note` that says to check the official
  page and that it is not legal advice. Name an authority only if you saw the state's own
  page on the `checked` date.
- Every requirement is also published in one flat file at
  `/open/atlas/data/requirements.json`.
- `global.json` has only `checked` and `registries`, with a `scope` key on each registry
  (`global`, `europe`, `americas`, `oceania`).

## Matters and the finder

A **matter** is something a person or a company needs to deal with: identity documents,
personal tax, a vehicle, a company's annual filings, a court, a pension, an insurer, a data
protection complaint, or any activity above. The fixed list is `matters` in
`requirements.ts`. Each matter says who it applies to (`person`, `company` or both), which
registry kinds answer it nationally, and which agency roles answer it in a region or a city.

`findAuthorities({ subject, country, region?, county?, city?, matter })` returns the chain of
authority (international, national, regional, local), the recognised bodies, the
requirements and the Academy guides, each with a reason, its source file and its check
date. Every country can be asked. Where we hold no file it says "not researched yet" and
shows only bodies that work across borders. The page is `/open/atlas/find/`; the flat index
is `/open/atlas/data/finder.json`.

## Recognised bodies (`bodies.json`)

Bodies that are **not government authorities** but matter by law or by practice: world and
national federations, diver training agencies, safety bodies, standards bodies,
self-regulatory organisations, guarantee funds and professional councils. They are kept
apart from authorities so nobody mistakes one for the other.

- Every body is shown with the label "Recognised body, not a government authority".
- `type` is one of `bodyTypes` in `atlas.ts`. `scope` is `global`, `europe` or a country code.
- `recognisedFor` says what it is recognised for; `recognisedBy` says by whom, or "Not yet read".
- `relationships` link it to another body or authority by id (or by name, for a body we do
  not list): `member-of`, `commission-of`, `delegated-by`, `recognised-by`, `insurer-of`,
  `issues-on-behalf-of`, `exemption-holder-from`, `supervised-by`, `operates-for`. A
  relationship is `verified` only when we opened its `source` page on the checked date and
  it states the relationship. It is `found` when we saw it only in a search result or a
  title. Never both.
- A public body with a legal role, such as the Aero Club d'Italia, is an authority in its
  country file, not a recognised body.

## Legal structure and cultural norms

Each country file may have a `legal` section (`system`, `systemNote`, `government`,
`constitution`, `courts`, `lawsPublishedIn`, `sources`) and a `culture` section (`items`,
each with a `topic` from `cultureTopics` and a `source`). `status` is `researched`,
`outline` (from general reference, not yet checked on an official page) or `not-started`.
Cultural notes describe customs, never rank or stereotype people, stay free of religious
framing (public holidays may be listed as facts), and each one cites its source.

## Cities

A region may list `cities`. Each has a `code` and `codeScheme` (such as the CBS
gemeentecode in the Netherlands), `codeVerified`, a `portal`, and `agencies` with the same
roles as regions. Amsterdam, under Noord-Holland, is the first and the pattern for others.

## The regulator matrix

`src/content/regulators.ts` holds the matrix as typed data (P-251). It has three parts.

- **Authority types** (`authorityTypes`): 48 kinds of authority, such as `banking-supervisor`,
  `deposit-insurer`, `tenancy-body`, `childcare-licensing` or `animal-health`. Each has a
  `name`, a `group`, one plain sentence on what it `does`, and `definedBy`: the international
  text or network that describes the role (the Basel Core Principles, IADI, IAIS, IOSCO, ICAO
  and so on), with `verified`, `found` and `checked` like any address, or `null` where none
  exists.
- **Mappings** (`areaMatrix`, `matterMatrix`): every life area in `academy-tags.ts` and every
  matter in `requirements.ts` (so every activity) lists the `types` that regulate it, with a
  `reason`, and a `source` where one was read. Where nothing regulates it, `types` is empty
  and `none` says so plainly (diving, climbing, character). Tests fail if an area or matter
  has no row, or a row names an unknown type.
- **Levels** (`regionalTypes`, `notNational`): the types a country runs by region (today the
  United States: insurance, banking, professional licensing, tenancy, childcare, labour,
  driving, vehicles, companies, elections, consumer protection, utilities, vital records, tax
  and wildlife), and the national cells that therefore do not exist (shown as "regional").
  Each says why, with a source where we read one.

Entities say which types they fill:

- `types` (optional) on a registry or a recognised body: authority type ids. `typesNote`
  explains a type the name does not make plain (the IRS decides charity status).
- `types` (optional) on a regional or city agency. Without it, the role's default types
  (`roleTypes`) apply: `driving` fills `driving-licensing` and `vehicle-registry`.
- `source` (optional) on a registry or agency: how we know it, in words. It starts
  "Checked:", "Found:" or "Named only:" and names the page or directory.
- `checked` (optional) on an agency: its own check date.

A cell is **checked** (an entity with a checked address), **found** (an address found, not
yet checked), **named** (the entity is known, its address is not), **regional** (run below
national level here) or **missing**. `regulatorMatrix()` and `matrixSummary()` in
`atlas-check.ts` compute it; it is published at `/open/atlas/data/matrix.json` and on
`/open/data/`. Every cell that is not checked is a row on the research queue as
`authority:<type>` (P-252): missing cells are not started; found and named cells are due now.

## The research queue

**This is the whole-world backlog.** Every country and every first-level region, the
departments of France and every city we hold, crossed with every matter, activity and
section, and with every regulator matrix cell that applies there, is on the queue at `/open/atlas/data/queue.json`. It is built from the data, so it
never drifts from it. Each item is `researched`, `outline`, `stale` (checked more than 180
days ago) or `not-started`, with a next-check date. Not started and stale items are due now.
An item whose address is found but not checked is due now too.
The scheduled research run takes its batch from `atlas:check --next=N`. High-priority rows of the sources cross-check (`../sources/queue.json`, where our data and an outside reference disagree) come before it. Found addresses come
first (status `found`), then stale, outline and not started. For each found address the run
opens the exact page, then sets `verified: true, found: false`, or corrects the URL, or sets
it to `null` with both flags `false`. It never sets `verified` from a search result.

`atlas:check` also prints how many addresses are checked, found and unknown; the coverage
page at `/open/atlas/coverage/` shows the same three counts. The data moved to these rules on
2026-11-20 (P-224); the one-off script that did it has been removed, and git history keeps it.
