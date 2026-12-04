# Companies

Known companies by type, starting with rewards programs. Facts only.

Part of [Alyrova open data](../../README.md). Served on <https://alyrova.com/open/data/>.

Airline, hotel, car rental, rail and card issuer rewards programs: who runs each, where its official terms are, and how points or
miles expire as the terms page says on the checked date. No values, no rankings, no affiliate links and no recommendations. The rules
are in [RULES.md](RULES.md).

## Files

- `rewards.json`: the rewards programs.
- `RULES.md`: the rules for the file.

Each file is checked against [schema.json](schema.json) by `pnpm validate`.

## Fields

Each program has an `id`, `company`, `name`, `category`, `countryScope`, `url`, `termsUrl`, `verified`, `found`, `checked`, `programType`, `alliance`, `allianceVerified`, `expiry`, `expirySource`, `membershipFee` and `note`. `expiry` is null where we did not read the rule. Addresses follow the checked, found or unknown rule of the atlas.

## Update cadence

Stale after 180 days, like the atlas. The daily research run takes the oldest first.

How it is rebuilt: Written by hand and by the daily research run. The atlas check in alyrova/cloud reads this file with the atlas.

## Sources

- Each company's own terms and help pages. See [sources.md](sources.md) for the hosts.

The list of sources and a table of every web host linked are in [sources.md](sources.md).

## Licence

Our own work in this dataset (the records, the structure and the notes) is under [CC BY 4.0](../../LICENSE) (decision D-73).
Suggested credit: "Alyrova open data (alyrova/data), companies". Upstream terms are kept and named per source:

- The companies' own pages are linked, not copied: [LICENSES/publishers-link-only.md](../../LICENSES/publishers-link-only.md). Company names and trademarks belong to their owners.
