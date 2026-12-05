# Help lines

**In danger now, call your local emergency number.** In the United States that is 911. For suicide or a mental health crisis in the
United States, call or text 988. This dataset is a list of where to find help. It is not a service, and it does not replace one.

An open list of crisis and help lines, run by organisations. `us.json` holds the national lines in the United States. `global.json`
holds, by country, the emergency number and the national suicide or crisis line, where we could read an official page.

Organisations only. We list no private person, no personal number and no email address.

## Files

| File | Holds |
| ---- | ----- |
| `us.json` | 24 national lines: 911, 988, the Veterans Crisis Line, and lines for domestic violence, sexual assault, trafficking, child abuse, elder help, addiction, poison, disasters, young people, parents, missing children, benefits and more |
| `global.json` | 35 country records: 27 emergency numbers (20 read on an official page) and 39 crisis lines (32 read on an official page) |

## Fields

`us.json` is `{ version, checked, about, lines }`. `global.json` is `{ version, checked, about, countries }`. A country has
`country` (ISO 3166-1 alpha-2, lower case), `name`, `emergency` (or null), `crisisLines`, `seeAlso` and `note`.

A line (`Line`) has:

- `id`: stable, never reused or renamed. Starts with the country code, such as `us-988-lifeline`.
- `name`, `operator` (who runs it), `authority` (who funds or authorises it). Null when the page does not say.
- `situations`: from a closed list: `suicide`, `mental-health`, `domestic-violence`, `sexual-assault`, `trafficking`, `child-abuse`,
  `elder-abuse`, `addiction`, `poison`, `disaster`, `homelessness`, `runaway`, `lgbtq-youth`, `lgbtq`, `veterans`, `missing-child`,
  `food`, `benefits`, `maternal-health`, `parenting`, `general`.
- `channels`: each has a `type` (`phone`, `text`, `chat`, `web`, `tty`, `video-relay`), a `value` (the number, short code or
  `https://` link), a `label`, a `keyword` (the word to text, if the page names one) and a `note`.
- `hours`, `languages` (codes) and `languagesNote`, `cost`: as the page states them. Null or empty when it does not.
- `confidentiality`: a short fact in our own words. We copy no text.
- `serves`: who the line is for.
- `url`: the official page we opened. `alsoRead`: other official pages we opened. `officialHosts`: the domains those pages and
  every link in the record sit on.
- `checked`: the day we read the page. `method` is always `read`.
- `verified` and `sourceKind`: see below.

An emergency record (`Emergency`) has `id` (`<country>-emergency`), `numbers` (each with `value`, `label`, `note`) and the same
source fields.

## What "verified" means

`verified: true` means we opened the operator's own page, or the page of the government that owns or authorises the line, and
read the number there. The `sourceKind` is then `operator` or `government`. The validator fails any other combination.

`verified: false` means the entry is a lead, not a fact. The `sourceKind` is `secondary` (another government's travel advice, an
international body, a news item) or `aggregator`, or the page was old or partial, and the `note` says why. Show these with
care, or not at all. We left out any entry we could not read on any official page.

## Rules

- **Privacy.** Organisations only. A phone number, text short code or relay number appears only if it is on the operator's own
  page and is listed for that record in `scripts/lib/help-line-contacts.ts`. The list is for this dataset only. The directory
  dataset keeps its own list, and a number on one list is not allowed by the other. Chat and web links must sit on the record's
  `officialHosts`. Email addresses are not allowed. `pnpm validate` fails on anything else.
- **Words.** Facts in our own words. We copy no text from the pages.
- **Safety.** No record says anyone qualifies or is safe. Every page that shows this data should lead with the emergency number.
- **Changes.** A change to hours or a moved link can merge once `pnpm validate` passes. A new line, a new number or a country
  needs a person to read the official page first.

## Seed, 5 December 2026

24 lines in `us.json`, all read on an official page. 35 countries in `global.json` at seed (the United States points to `us.json`). The
most populous countries and the countries the Academy covers (Italy, Spain, France, Canada, Mexico, the Netherlands, Portugal,
Switzerland, Singapore, Hong Kong, Australia, the United Arab Emirates, the United Kingdom, Germany, Ireland, New Zealand, India,
Japan and Brazil) were searched. Many could not be read on an official page in this pass, and they are left out. Some official
pages blocked our reader or failed to load. Where only an old page, a foreign government's advice or a news item was found, the
entry is `verified: false`.

## Top-60 pass, 5 December 2026

Five more countries: South Korea (109), Malaysia (999 and Talian Kasih 15999), Ukraine (Lifeline Ukraine 7333, and 112 as a
lead), Uganda (Sauti 116, a lead) and Sri Lanka (1926, a lead). 40 records in `global.json`. Verified in this pass: Korea 109,
Malaysia 999 and 15999, Lifeline Ukraine. Leads, `verified: false`: Ukraine 112 (undated roll-out page), Sauti 116 (UNICEF page,
not the ministry's), 1926 (a 2020 telecom partner page).

Still left out, with what we found: Peru (gob.pe pages failed to load again), Kenya (the Red Cross page lists 1199 but does not say
what it is for), Ghana and Morocco (news, embassy and travel pages only), Russia (the operator's report link was too long for our
reader; school pages only), Egypt, Tanzania and the rest of the list (aggregators, news or UN pages only). Firecrawl was out of
credits again, so this pass used web search and fetch only.

## Cadence

Re-check every line every 90 days. Hours, numbers and operators change.

## Sources

See [sources.md](sources.md). Terms of each source:
[LICENSES/us-government-works.md](../../LICENSES/us-government-works.md),
[LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).

We did not read the terms of any nonprofit operator or any non-US government site. Those are link only: facts and a link, in our
own words.

## Licence

Our own work is CC BY 4.0 ([LICENSE](../../LICENSE)). Upstream terms stay with their owners; see the links above.
