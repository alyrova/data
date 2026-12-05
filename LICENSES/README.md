# Upstream terms

Our own data is under [CC BY 4.0](../LICENSE). That covers what we wrote: the records, the structure, the notes and the checks.
It cannot cover what other people own. This folder says, for each outside source, what its terms are and what we took from it.

One file per source. A dataset names its sources in `schema.json` (`x-upstream`) and links each file in its README under
"Licence". `pnpm validate` fails when a name has no file, or a file has no dataset.

## What each file shows

- The owner's own words on its terms, with the page we read and the day (4 December 2026 unless a file says otherwise).
- What we took: a value, a code, a name, or only a link.
- What you must do to reuse it.

## The files

| File | Source | Terms | Taken into |
| ---- | ------ | ----- | ---------- |
| [natural-earth.md](natural-earth.md) | Natural Earth | Public domain | sources |
| [cia-world-factbook.md](cia-world-factbook.md) | CIA World Factbook (last edition, via a copy) | Public domain (US Government work; CIA site policy) | sources |
| [wikidata.md](wikidata.md) | Wikidata | CC0 1.0 | sources (no values yet) |
| [unicode-cldr.md](unicode-cldr.md) | Unicode CLDR release 48 | Unicode License v3 | atlas |
| [us-census-boundaries.md](us-census-boundaries.md) | US Census Bureau cartographic boundaries, via us-atlas | US Government work; ISC for the TopoJSON | places |
| [us-government-works.md](us-government-works.md) | US federal agencies (BLS, CMS, IRS, FAA, FEMA, CDC and others) | Not under copyright (17 U.S.C. 105) | most datasets, benefits, local-help (lsc.gov) |
| [national-statistics-offices.md](national-statistics-offices.md) | Statistics Canada, INE (Spain), Istat, INEGI, SingStat | Each office's open licence | costs |
| [openstreetmap.md](openstreetmap.md) | OpenStreetMap | ODbL 1.0 (share-alike, in `.odbl.json` files only) | placeviews (no values yet) |
| [whosonfirst.md](whosonfirst.md) | Who's On First | Mixed, per source; link to the licence | placeviews (no values yet) |
| [us-state-agency-pages.md](us-state-agency-pages.md) | Motor vehicle and benefits agency pages of the 50 states and DC | Link only; facts in our own words | directory, benefits |
| [company-official-pages.md](company-official-pages.md) | Support and legal pages of nine large companies | Link only; facts in our own words | directory |
| [florida-agency-pages.md](florida-agency-pages.md) | Florida Department of Elder Affairs, Department of Children and Families and Division of Emergency Management pages | Link only; facts in our own words | local-help |
| [local-help-operators.md](local-help-operators.md) | Food banks, legal aid, 211, domestic violence coalition and Red Cross pages in Florida | Link only; facts in our own words | local-help |
| [publishers-link-only.md](publishers-link-only.md) | Everyone else we link to | Not individually checked | all datasets |

## What we did not do

We checked the terms of the sources whose content is in the data: the first rows above. For the long list of other pages we
link to, we keep facts and a link, and we did not read each site's terms. [publishers-link-only.md](publishers-link-only.md)
says what that means. If an owner asks us to remove a record, we do.
