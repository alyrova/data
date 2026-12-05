# Directory

An open directory of organisations and the ways to reach and transact with them. It lets a person, or an AI worker acting for a
person, pick the right channel: a portal, a phone line, a form, a postal address. It also says what an organisation says about
authorised agents (power of attorney, third-party forms) and about automated access.

It sits over the other datasets and links to them by id. It does not copy them. An organisation names its atlas registry
(`refs.atlas`), its atlas state agency (`refs.atlasAgencies`), its places id (`place.placeId`), its processes
(`refs.processes`), and its platform, insurer or rewards-program records.

The wider spec is `alyrova-org/1`: the same fields, which an organisation can publish itself at `/.well-known/alyrova-org.json`. This
dataset is the directory of those records that we read ourselves. The spec text is in the Alyrova product docs (`DIR-` series).

## Files

| File | Holds |
| ---- | ----- |
| `federal.json` | The 15 cabinet departments plus IRS, SSA, USCIS, passports, Medicare, USPS, FTC, CFPB and FCC |
| `states-dmv.json` | The motor vehicle agency of each of the 50 states and DC |
| `companies.json` | Nine large companies: banks, card issuers, telecoms, an insurer and an airline |

## Fields

Each file is `{ version, checked, about, orgs }`. An organisation (`Org`) has:

- `id`: stable. Never reused or renamed. Federal ids match the atlas id where one exists (`us-irs`). States are `us-<state>-dmv`.
  Companies are `co-<name>`. Other datasets point here by this id (`org_ref`).
- `name`, `kind`, `sector`, `website`, `officialHosts`: who it is, and the domains it owns. Every link in the record must sit on
  one of those domains.
- `place`: where it governs or serves: `country`, `region` (an atlas region code such as `US-CA`, or null), `placeId` (an id in
  the places dataset; `US` for the country) and `level`.
- `refs`: ids in other datasets. The validator checks every one.
- `channels`: each has a `type` (`phone`, `tty`, `fax`, `postal`, `email`, `web-form`, `portal`, `api`, `chat`, `in-person`), what
  it is for (`purpose`), who it is for (`audience`), the `value`, `hours` as printed, `languages`, what it `requires` (identity
  and documents; null means the page did not say), a published `responseTime` (null when none), and its `evidence`.
- `representation`: whether the organisation deals with an authorised agent (`yes`, `no`, `unclear`, `not-read`) and by which
  form or route.
- `automatedAccess`: what its terms say about robots and AI agents: `allowed`, `restricted` (only under stated conditions),
  `forbidden` (without written permission), `unclear` (terms read, no rule found) or `not-read`.
- `evidence`: each item has the page (`url`), how we got it (`read`: we opened it; `found`: seen in a search result;
  `atlas`: taken from the atlas record), the day, and who did it (`agent:` or `person:`).
- `status`: `read` or `link-only`. `claim.state`: `unclaimed` until the organisation claims and verifies its entry.

## Rules

- **Privacy.** Organisations only. No person, no home address, no personal number. A phone number, fax number or postal address
  appears only if it is on the organisation's own page and is listed for that organisation in `scripts/lib/published-contacts.ts`.
  Email addresses are not allowed in this dataset. `pnpm validate` fails on anything else.
- **Evidence.** Every row, and every channel, names its evidence. A link that sits off the organisation's own domains fails.
- **Words.** Facts in our own words. We copy no text. A short quote appears only in `LICENSES/` where the owner's words are the fact.
- **Honest depth.** `link-only` means we have the organisation and a link, and no more. `found` evidence is weaker than `read`.
- **Changes.** A change to hours or a moved link can merge once `pnpm validate` passes. A new organisation, a new channel or
  anything about representatives or automated access needs a person. See `docs` in alyrova/workforce, role `directory-steward`.

## Seed, 5 December 2026

24 federal organisations (18 read, 6 link only), 51 state motor vehicle agencies (5 read, 46 link only) and 9 companies (8 read,
1 link only). Pages that did not load, or that block automated readers, are link only or left out and say so in `note`.

## Cadence

Re-check a federal or company row every 90 days, and a state row every 180 days. Hours and links can move sooner.

## Sources

See [sources.md](sources.md). Terms of each source:
[LICENSES/us-government-works.md](../../LICENSES/us-government-works.md),
[LICENSES/us-state-agency-pages.md](../../LICENSES/us-state-agency-pages.md),
[LICENSES/company-official-pages.md](../../LICENSES/company-official-pages.md),
[LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).

## Licence

Our own work is CC BY 4.0 ([LICENSE](../../LICENSE)). Upstream terms stay with their owners; see the links above.
