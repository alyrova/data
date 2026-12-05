# Benefits

US public benefits, in plain terms: which programs exist, who runs them, who they are for, how to apply, how to appeal, and where each
state's official place to apply is.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

## Read this first

- **This is not legal advice.** It is not a decision about anyone. Eligibility fields name the factors a program looks at. They never
  say a person qualifies.
- **Rules change.** Income limits, dollar amounts and dates change often, some every year. This dataset names the tests and does not
  repeat the amounts.
- **Check with the agency.** Before you rely on a record, open the program's own page (`officialUrl`) or call the agency. States
  differ, and a county or local office may decide.
- **Say "you may qualify."** Any app that uses this data should say that, and should say plainly that it is AI and not a social worker
  or a lawyer.

## Files

| File | Holds |
| ---- | ----- |
| `federal.json` | 44 federal programs in food, health, income, housing and energy, phone and internet, older adults, work, legal and tax help, and disaster aid |
| `states.json` | For the 50 states and DC, the place to apply or the state program page. Partial: see "What is missing" |
| `schema.json` | JSON Schema for both files |
| `sources.md` | Where the facts came from, and a table of every host we link to |

## Fields: `federal.json`

Each file is `{ version, checked, about, programs }`. A program has:

- `id`, `name`, `category`, `status` (`active` or `ended`). Ids are stable and never reused.
- `agency` and `authority`: the federal agency, and the law or rule. `statedOnPage` is true when the program page we read names the
  law. The section numbers are US Code citations from our own knowledge, not read from each page.
- `runBy` (`federal`, `state`, `local` or `mixed`) and `runByNote`: who takes applications and decides day to day.
- `whoItsFor` and `eligibility`: the income test, the asset test, age, disability and citizenship rules, and other factors.
- `whatYouGet`, `howToApply` (online, phone, in person or mail, with the official link), `documents`, `timeToDecide`, `appeal`.
- `representative`: whether a caregiver or authorised representative can apply for someone, and how.
- `officialUrl`, `sources` (each page, `read` or `found`, and the day), `checked`.
- `unread`: the fields that come from general knowledge of the program, not from text we read on the page. Confirm them.

`found` means we saw the page in a search result and did not open it. `read` means we opened it.

## Fields: `states.json`

`{ version, checked, about, programs, coverage, national, states }`. Each state (`us-al` to `us-wy`, plus `us-dc`) has `entries`.
An entry has `program` (one of `snap`, `medicaid`, `tanf`, `liheap`, `wic`, `ui`, `sua`, `ship`, `aps`, `211`), the `name`, `agency`
(null when the source did not name one), `url`, `infoUrl`, `via` (where we got the link), its `source`, and `verified`.

`verified: true` means we opened the state's own page, or read it as a search excerpt, and it matched; the entry note says which. `verified: false` means we took the link from a federal, national or third-party directory, or only saw it in a search result, and did not confirm it on the state's page. Some links may be out of date, and a few are plain `http`. `via` says where each link came from. For 211, `via: provider-page` means the 211 provider's own site: most 211 services are run by a United Way or another nonprofit, not the state, so a 211 entry is verified when we opened the provider's own page or a state page that names it.

Counts per service (entries, then how many are verified): SNAP 51 (51 verified), Medicaid 51 (6 verified), TANF 51 (35 verified), LIHEAP 45 (0 verified), WIC 51 (25 verified), Unemployment Insurance 51 (5 verified), State Unit on Aging 51 (0 verified), SHIP 51 (0 verified), Adult Protective Services 51 (6 verified), 211 35 (26 verified).

## What is missing

- **Federal.** The pages for NSLP, SBP, WIC, TANF, Section 8 and others gave little on documents, decision times and appeals. Those
  values are marked in `unread` and need a read of the program page. TANF and LIHEAP pages on acf.gov would not load.
- **States.** Full coverage (51 entries): SNAP, Medicaid, TANF, WIC, Unemployment Insurance, State Unit on Aging, SHIP, Adult Protective Services. Partial: LIHEAP (6 states missing), 211 (35 states). For 211 we found no single statewide page for AL, AK, AR, CA, FL, GA, KY, MS, MT, NH, NY, ND and TN: several of these run 211 through regional United Ways, and for others no official or provider page came up in search. Idaho and New Jersey 211 are still unconfirmed. `coverage` in `states.json` shows the counts.
- **Verification.** 154 of 488 state entries are verified. Many verified entries were read as a search excerpt of the state's own page, not opened in full. The rest need the state page opened.

## Update cadence

Re-check a federal row every 90 days and a state row every 180 days. Dollar and percent limits change every year. A change to a link
can merge once `pnpm validate` passes. A new program, a new field or anything about who may apply for someone needs a person.

How it is rebuilt: written by hand from the agency pages, with research runs. A person reviews each change as a pull request.

## Sources

See [sources.md](sources.md). Terms of each source:
[LICENSES/us-government-works.md](../../LICENSES/us-government-works.md),
[LICENSES/us-state-agency-pages.md](../../LICENSES/us-state-agency-pages.md),
[LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE).
Suggested credit: "Alyrova open data (alyrova/data), benefits". Upstream terms are kept and named per source:

- Facts from US federal pages: [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md).
- State agency pages: link only, [LICENSES/us-state-agency-pages.md](../../LICENSES/us-state-agency-pages.md).
- Everyone else (a national adult protective services group, the SHIP help centre, the Legal Services Corporation and USAC): facts and
  links only, [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).
