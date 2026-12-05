# Local help

**In danger now, call 911.** For suicide or a mental health crisis in the United States, call or text 988. This dataset is a list of
where to find local help. It is not a service, and it does not replace one. We are an AI and open data, not a social worker or a
lawyer. A county page can say you may qualify for help. It never says you do.

An open list of local help organisations, by county, one state at a time. `fl.json` is Florida, the first state. It is keyed by
Florida's 67 counties. National and state crisis lines are in the [help-lines](../help-lines/README.md) dataset.

Organisations only. We list no private person, no email address and no street address of a domestic violence center.

## What a county record links to

| Field | What it is | Counties with one |
| ----- | ---------- | ----------------: |
| `aaa` | The Area Agency on Aging (Florida's 11 planning and service areas) | 67 |
| `adrc` | The Aging and Disability Resource Center (Elder Helpline). The same 11 agencies | 67 |
| `foodBank` | The Feeding America food bank that serves the county (9 food banks) | 67 |
| `legalAid` | The legal aid program funded by the Legal Services Corporation (7 programs) | 67 |
| `twoOneOne` | The county's 211 provider (11 providers) | 66 |
| `dvCenter` | A certified domestic violence center (41 centers) | 66 |
| `coc` | The Continuum of Care lead agency for homelessness (27 agencies) | 64 |
| `emergencyManagement` | The county emergency management office, for disasters (67 offices) | 67 |
| `redCross` | The American Red Cross chapter (11 chapters in two regions) | 67 |

A field is an empty list when we could not read a source for it. We never guess. Pasco has no 211 provider here because two pages
of the Florida 211 network disagree. Osceola has no domestic violence center because the coalition's list shows none; DCF's own
center finder is an interactive report our tools could not read (checked again 2026-12-05). Baker has no Continuum of Care lead
agency because neither DCF homelessness page lists one. Dixie and Union are left empty because two DCF pages disagree (checked
2026-12-05): www.myflfamilies.com/homelessness names Keys to Home for Alachua, Bradford, Gilchrist, Levy and Putnam only, while
myflfamilies.com/services/abuse/homelessness names the TaskForce for Ending Homelessness for those five counties plus Dixie and
Union. A person should ask DCF which is current.

State level, in `statewide`: the Florida Elder Helpline, the Florida DCF ACCESS site and call center (to apply for SNAP, Medicaid
and cash help), and the Florida Domestic Violence Hotline. We found no page that names ACCESS customer service centers by county,
so no county links to ACCESS.

## Fields

`fl.json` is `{ version, checked, about, state, statewide, organizations, counties }`.

An organisation has:

- `id`: stable, never reused or renamed. Starts with `fl-`.
- `roles`: what it does, from a closed list. One organisation can have two roles (an area agency is also an ADRC).
- `name`, `url` (the organisation's page, or the link a source gives for it, or null), `officialHosts` (the domains it uses).
- `phones`: a number with a label and a note. Most records have none. See "Privacy".
- `source`: the page we opened for the organisation, its `kind` and the day we read it.
- `coverageSource`: the page we opened for the counties it serves. Null only for a statewide record that no county links to.
- `verified` and `note`: see below.

A county has `id`, `name`, `fips` and the nine lists above, each a list of organisation ids.

## What "verified" means

`verified: true` means both the `source` and the `coverageSource` are the organisation's own page or a government page
(`kind` is `operator` or `government`). The validator fails any other combination.

`verified: false` means a lead, not a fact: the page is a state association, a funder or a list, or the page was unclear, and the
`note` says why. Show these with care. Of the 187 organisations, 129 are verified. Not verified: the 11 211 providers (read on the
Florida 211 network page, not their own), the 41 domestic violence centers (read on the coalition's list), Feeding the Gulf Coast
and Feeding Tampa Bay (counties from Feeding Florida), Legal Services of North Florida (counties from the Florida Bar Foundation
list) and the Northwest Florida, Capital Area and Northeast Florida Red Cross chapters (each page's search description names different counties from its main text; we follow the main text, and the main texts of the eleven chapters share the 67 counties once each).

## Rules

- **Privacy.** Organisations only. A phone number appears only if the page we read lists it and it is listed for that record in
  `scripts/lib/local-help-contacts.ts`. That list is for this dataset only. Only the area agencies, the Elder Helpline, ACCESS,
  the Florida Domestic Violence Hotline and the 211 providers (dial 211) have a number. `pnpm validate` fails on any other number
  and on any email address.
- **Words.** Facts in our own words. We copy no text from the pages.
- **Safety.** Every page that shows this data should lead with 911. No record says anyone is safe or qualifies. For domestic
  violence, send a person to the hotline or 911, and never publish a shelter address.
- **Changes.** A moved link can merge once `pnpm validate` passes. A new organisation, a new number or a new state needs a person
  to read the page first.

## Seed, 5 December 2026

Florida, read on 5 December 2026. The Firecrawl service was out of credits, so every page was read with web search and fetch. The
fetch tool gives a summary of a page, not the page, so a person should spot-check the county lists before a release.

## Cadence

Re-check every record every 90 days, and after each hurricane season.

## Sources

See [sources.md](sources.md). Terms of each source:
[LICENSES/us-government-works.md](../../LICENSES/us-government-works.md),
[LICENSES/florida-agency-pages.md](../../LICENSES/florida-agency-pages.md),
[LICENSES/local-help-operators.md](../../LICENSES/local-help-operators.md),
[LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).

We did not read the terms of any of these sites. They are link only: facts and a link, in our own words.

## Licence

Our own work is CC BY 4.0 ([LICENSE](../../LICENSE)). Upstream terms stay with their owners; see the links above.
