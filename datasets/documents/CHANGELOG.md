# Changelog for the open catalogue of government documents

The published file carries `catalogueVersion` from `index.ts`. This file says what changed.
Earlier versions were not logged here.

## 2026.11.20-3

- 214 document types learned by the research runs of 2026-11-20 (170 US, 14 Spain, 12 Italy,
  9 France and 9 Germany, a new country file), merged by `scripts/learned-merge.mjs`. Each has
  its research source and `learnedFrom`. Validity, fields and numbers are "not researched yet";
  `howToGet` is found, not yet checked.
- New fields: `originalAt` (where the original or official record is held), `transacts` (what
  it does in law: proves a fact, creates or changes a right, records an event, or authorises
  someone, with the research's own sentence) and `entities` (person, LLC, trust, vessel and so
  on). The kind of transaction and the category are classified by a plain rule from the
  research's sentence. Three existing entries gained the new fields: the Social Security card,
  the US passport book and the French Sirene notice.
- New category: Trusts and estates.
- State documents keep the state in the id and in `region`: `us.fl-declaration-of-domicile` in
  US-FL. Ten documents were left out: data exports from private companies, two EU rights and
  the apostille, which has no country file.

## 2026.11.20-2

- "Verified" on an address now has one strict meaning (P-236): we opened that exact page on
  the `checked` date. `howToGet` and each authority in `authorities.json` have a new `found`
  flag for weaker evidence, such as a search result. Never both.
- `howToGet` stays checked where the entry had every part read on an official page, or where
  its address is one of the entry's own sources: 51 of 57. The other 6 are now found. All 18
  checked authorities in `authorities.json` are now found: nothing records their pages were
  opened. `scripts/atlas-migrate-found.mjs` made the change. Content parts (validity, fields,
  number formats) keep their rule: read on an official page.
