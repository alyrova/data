# Known companies, by type

> **Where this came from.** These rules were written in alyrova/cloud (D-73 moved the data here). Paths such as `src/content/...` and
> commands such as `atlas:check` name code that still lives in that repository: the site, the finder and the research checks.
> `datasets/` here is what was `src/content/` there. Build scripts are in `scripts/build/`.

An open list of the companies people deal with most, sorted by a fixed list of
categories. Each entry says who runs it, where its official site and terms are, and when we
checked. It starts with rewards programs. Other software may use it.

## Rules

- **Facts only.** No values, no rankings, no "best", no affiliate links, no card
  recommendations. We do not take money to list a company.
- **Official addresses only.** `url` and `termsUrl` are on the company's own site, or `null`.
- Each entry's addresses are in exactly one of three states (decision P-236):
  - **Checked:** `verified: true, found: false`. On the `checked` date we opened the exact
    pages at `url` and `termsUrl` and they say what we record.
  - **Found:** `verified: false, found: true`. Weaker evidence only, such as the address in
    a search result or a page on the same host. The site links it with the label "Found, not
    yet checked", and the daily research run checks it first.
  - **Unknown:** both `false`. The site does not link it.
- `verified` and `found` are never both `true`.
- `category` is one of the keys of `companyCategories` in `src/content/companies.ts`. The
  list grows by decision.
- `countryScope` is a list of ISO 3166-1 codes, or `["global"]`.
- Every file has a `version` and a `checked` date. Changes are listed in
  `../atlas/CHANGELOG.md`.

## Rewards programs (`rewards.json`)

Extra fields:

- `programType`: `airline`, `hotel`, `car-rental`, `card-issuer`, `alliance` or `rail`.
- `alliance`: `star-alliance`, `oneworld`, `skyteam` or `null`. `allianceVerified` says
  whether we read the membership on an official page. Today none is checked.
- `expiry`: how points or miles expire, in our own words, from what the terms page states on
  the `checked` date. `null` if we did not read it. Never from memory or a blog.
- `expirySource`: where we read it: `terms`, `faq`, `announcement` or `issuer-page`.
- `membershipFee`: what the terms say about a fee to join, or `null` if they say nothing we
  read.

The list is published at `/open/companies/data/rewards.json`. The `atlas:check` script
checks it with the atlas.
