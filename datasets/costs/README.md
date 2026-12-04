# Costs

What life stages cost by US state and country, and what cloud services cost at three tiers.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

`life-costs.json`: what a household, a first apartment, a child, a car, care in later life and a funeral cost, by US state and
Academy country, from official statistics and named surveys. `cloud-costs.json`: what email, storage, backups, passwords, AI and
hosting cost at three tiers and three sizes, with bundles. Not advice. Every figure and price names its source, the year it
describes and the day we read it. A figure we could not read is listed in `gaps` with a reason, never filled with a guess.

## Files

- `life-costs.json`: figures by place and life stage.
- `cloud-costs.json`: item prices and bundles.

Each file is checked against [schema.json](schema.json) by `pnpm validate`.

## Fields

Both files have `name`, `version` (`YYYY.MM.DD-N`), `updated`, `licence`, `note` and `sources`. Life costs add `stages`, `places`, `figures` and `gaps`. A figure has a `place`, `stage`, `label`, `value`, `currency`, `period`, `year`, `status` (`verified` when the exact page was read, `lead` when seen second-hand), `checked` and `source`. Values are in the source's currency and period. Nothing is converted. Cloud costs add `assumptions`, `items` and `bundles`; totals are computed from item prices.

## Update cadence

A figure is as old as its survey, and shows its year. We re-read a source when its owner publishes a new edition. The `version` and `updated` fields say when we last changed a file.

How it is rebuilt: Written by hand and by research runs from the sources listed in each file. There is no script. A person reviews each change as a pull request.

## Sources

- US federal figures: the Bureau of Labor Statistics, the Census Bureau, the Department of Agriculture, the Department of Labor, CMS, Medicaid.gov and the Social Security Administration.
- Other countries: Statistics Canada, INE (Spain), Istat, INEGI and Singapore's Department of Statistics.
- Named surveys and providers: AAA, CareScout (Genworth), the National Funeral Directors Association, and the cloud providers' own price pages.

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), costs". Upstream terms are kept and named per source:

- Credit lines and terms for the five foreign statistics offices: [LICENSES/national-statistics-offices.md](../../LICENSES/national-statistics-offices.md).
- US federal figures: [LICENSES/us-government-works.md](../../LICENSES/us-government-works.md).
- Surveys, trade bodies and cloud providers: facts and links only, [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md).
