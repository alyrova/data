# Changelog for the open atlas and known companies data

Each data file carries a `version`. This file says what changed.

## 2026.12.04-3

- Daily research run of 2026-12-04 (`us.json` only, now 2026.12.04-3). An open PR already
  covered the queue's first 123 items (California, Delaware, Florida, Georgia, Hawaii — see
  `research/2026-12-04`, not yet merged), so this run moved to the next distinct part of the
  queue instead of duplicating it: Iowa, Idaho, Illinois and Indiana, 104 queue items in all.
  40 distinct addresses opened and moved from "found" to checked.
- Firecrawl was out of daily credits for the whole run (confirmed by this account's other runs
  today too); every page was read with WebFetch instead.
- **Addresses corrected after a redirect or a dead page:**
  - Iowa's tax agency, `tax.iowa.gov`, now redirects to `revenue.iowa.gov`.
  - Iowa's utilities regulator, `iub.iowa.gov` (Iowa Utilities Board), now redirects to
    `iuc.iowa.gov` (renamed the Iowa Utilities Commission; the page itself still carries the
    old "IUB" name in places).
  - Indiana's Election Division address, `indianavoters.in.gov`, no longer resolves; corrected
    to `in.gov/sos/elections/`, confirmed on the Secretary of State's own site.
- **Could not be opened today, left as "found":**
  - Illinois Secretary of State, Driver Services and Business Services (`ilsos.gov`): the
    homepage loaded but returned a stale 2021-22 appointment notice, not a current page for
    either service, and the specific sub-pages tried (`/departments/drivers.html`,
    `/departments/business_services/`) are blocked by the site's `robots.txt` for every reader
    this run had. Someone will need to open these by hand.
  - Illinois Commerce Commission (utilities), `icc.illinois.gov`: blocked by `robots.txt`.
  - Iowa Secretary of State, Elections Division, voter information page: failed with a client
    error on two tries.
- No overlap with `research/2026-12-04` (the other atlas PR open today): that PR's batch and
  this one are disjoint parts of the research queue, confirmed before this run started.

## 2026.12.04-2

- Continuation of today's run (`us.json` only, now 2026.12.04-2), on the same branch and PR as
  2026.12.04-1. This time both Firecrawl and WebFetch were available, so the rest of that run's
  batch — all 58 unique found-but-unverified addresses across California, Delaware, Florida,
  Georgia and Hawaii, plus one national prerequisite — were opened and checked today.
- **National prerequisite filled:** the FBI's National Instant Criminal Background Check System
  (NICS) registry had `url: null`. It is now `https://ucr.fbi.gov/nics/nics` (FBI CJIS/UCR site),
  verified.
- **California (8 agency addresses, 1 requirement):** DMV ID cards, DCA (also the
  professional-licence requirement), BOE property tax, Courts self-help, DFPI banking, DFPI
  securities, DRE (a tenant/landlord guide published by the department, not its homepage), and
  CDSS child care licensing. The DMV address on file was missing a hyphen and redirected to the
  corrected path.
- **Delaware (9 agency addresses, 1 requirement):** Superior Court weapons permits, Dept of
  Insurance consumer services, DMV Real ID, DPR (also the professional-licence requirement),
  Justice of the Peace Court, Office of the State Bank Commissioner, DOJ Investor Protection
  Unit, DOJ landlord-tenant unit, and the Office of Child Care Licensing — whose address moved
  (`education.delaware.gov/families/occl/` now redirects to `.../birth-age-5/occl/`).
- **Florida (17 agency addresses, 11 requirements):** vital records, driving, elections (moved:
  `dos.myflorida.com` now redirects to `dos.fl.gov`), business formation (same move), state tax
  (floridarevenue.com redirects to its `/Pages/default.aspx`), wildlife licensing, consumer
  services, driver ID cards, property tax oversight, courts help, OFR banking, OFR securities,
  DCF child care, FWC boating, boat/fish/hunt licensing, concealed-weapon licensing, and health
  insurance consumer services (moved, same domain). Two addresses needed real correction, not
  just a redirect: **labour** (`floridacommerce.gov` does not resolve at all; the Florida Dept
  of State's own "State Agency Homepages" directory, opened the same day, confirms the
  department's current address is `https://www.floridajobs.org/`) and **own-firearm**
  (`fdle.state.fl.us/FPP/FAQs2` and every other `/FPP/*` path on that site now 404; FDLE moved
  this content to `/records-services/firearm-purchase-program`, found via the site's own
  homepage links). Professional licensing (`myfloridalicense.com`) redirects to
  `www2.myfloridalicense.com`.
- **Georgia (10 agency addresses, 9 requirements):** vital records, driver services, elections,
  the Secretary of State (companies), revenue, wildlife licensing and boating, the firearms
  carry-licence page (county probate courts handle it), consumer protection, the state health
  exchange, and the fish/hunt licensing pages. No redirects or dead links.
- **Hawaii:** the one address left over from 2026.12.04-1 (wildlife/hunting licensing) checked
  cleanly, along with the 7 requirement rows that point at the same offices 2026.12.04-1 had
  already verified as agencies but left unverified as separate requirement entries (vital
  records, driving, elections, taxation, boating, hunting). **Correction to 2026.12.04-1:** its
  "companies" agency entry recorded `hbe.ehawaii.gov/BizEx/home.eb` as verified, but that address
  now serves only a notice that the Business Registration Division's portal moved to
  `https://hbe.dcca.hawaii.gov/` ("Redirecting in 10 seconds..."). The new portal was opened and
  confirmed today; both the agency and the form-company requirement now point to it.
- Every change above carries `verified: true, found: false, checked: "2026-12-04"` and a `source`
  note naming the page opened and a supporting quote, per P-236.

## 2026.12.04-1

- Daily research run of 2026-12-04 (`us.json` only, now 2026.12.04-1). The queue's next batch
  (`atlas:check --next=100`) was entirely found-but-unverified addresses across five states:
  California, Delaware, Florida, Georgia and Hawaii (58 unique addresses).
- **Both readers were down for almost the whole run.** Firecrawl refused the very first call
  with an insufficient-credits error, so it was not used again. WebFetch (via the `web-fetch`
  helper) then failed on every California, Delaware, Florida and Georgia address — all with the
  same `PROVENANCE_REQUIRED` error ("the user did not answer an earlier permission request in
  time... do not retry"), tried once in parallel batches and again sequentially with the same
  result. This is the same approval-timeout failure noted in 2026.12.03-3 and 2026.12.03-2;
  it has now blocked three runs in a row and looks like a standing problem with this
  environment's WebFetch approval step, not a one-off. **Flagging for the founder:** until
  WebFetch approvals or a self-hosted Firecrawl (`FIRECRAWL_API_URL`) are fixed, a research run
  can only make progress on whichever addresses happen to load.
- Hawaii's 8 addresses were the exception — 7 of 8 loaded normally through WebFetch and are now
  checked: vital records, driving licences (county offices), elections, business registration,
  taxation, boat registration and consumer protection. Why Hawaii loaded when nothing else did
  is not clear; it may simply be the one domain group the approval step let through this run.
- The 8th Hawaii address (the hunting/wildlife licence page, `hunting.ehawaii.gov`) hit the same
  `PROVENANCE_REQUIRED` error as the other states and stays found, not yet checked. A side
  search for Hawaii's missing firearms/concealed-carry authority (`public-safety`, still
  `url: null`) also failed: the one candidate page tried, the Attorney General's firearms page,
  returned a site error, so the gap stays unresolved and unguessed.
- **Left for the next run, unchanged:** all 8 California, 9 Delaware, 20 Florida and 10 Georgia
  addresses from this batch — every one of them loaded neither through Firecrawl nor WebFetch
  today. None were edited; none should be treated as checked.
- **Cleanup, unrelated to today's readers:** four stale duplicate agency entries found while
  reading these states' data (a prior run appended a second, more complete entry instead of
  replacing the first) were removed, keeping the newer, fully-sourced one in each case:
  California labour (Department of Industrial Relations), and Delaware labour (Department of
  Labor), utilities (Public Service Commission) and insurance (Department of Insurance — this
  pair also had a stale `url: null` "named only" entry sitting alongside an already-verified one
  with a real URL). No address, name or fact changed; only the leftover duplicate rows were
  removed.
- None of the 5 high-priority cross-check rows in `src/content/sources/queue.json` concern the
  United States (they are all `crosscheck/subdivisions` disagreements for Cape Verde, the
  Dominican Republic, Guinea-Bissau, St Kitts & Nevis and Thailand), so none applied to this
  batch and none were touched.

## 2026.12.03-4

- Daily research run of 2026-12-03 (`us.json` only, now 2026.12.03-4). Closed out the 15 states
  left over from the labour/utilities/insurance regulator pass in PR #72: Louisiana, Maine,
  Maryland, Massachusetts, Michigan, Minnesota, Mississippi, Missouri, Montana, Vermont,
  Virginia, Washington, West Virginia, Wisconsin and Wyoming. 44 agency addresses opened and
  moved from "found" (or, for insurance, "named only") to checked.
- **Insurance-regulator gaps filled** (addresses that had no URL on file): Louisiana Department
  of Insurance (ldi.la.gov), Maine Bureau of Insurance (maine.gov/pfr/insurance), Maryland
  Insurance Administration (insurance.maryland.gov), Massachusetts Division of Insurance
  (mass.gov/orgs/division-of-insurance), Michigan Department of Insurance and Financial Services
  (michigan.gov/difs), Minnesota Department of Commerce, Insurance Division
  (mn.gov/commerce/insurance/about — the division's root address redirected to a bot-check page,
  so we recorded its "about" page instead), Mississippi Insurance Department (mid.ms.gov),
  Missouri Department of Commerce and Insurance (insurance.mo.gov), Montana Commissioner of
  Securities and Insurance (csimt.gov), Vermont Insurance Division (dfr.vermont.gov/insurance),
  Virginia Bureau of Insurance (scc.virginia.gov/pages/Bureau-of-Insurance), Washington Office of
  the Insurance Commissioner (insurance.wa.gov), West Virginia Offices of the Insurance
  Commissioner (wvinsurance.gov), Wisconsin Office of the Commissioner of Insurance (oci.wi.gov)
  and Wyoming Department of Insurance (doi.wyo.gov).
- **Addresses corrected after a redirect or a dead page:** Maryland's Public Service Commission
  (`psc.state.md.us` now redirects to `psc.maryland.gov`), its Department of Labor (now without
  `www`), Mississippi's Public Service Commission (the old `psc.state.ms.us` could not be
  loaded; current site is `psc.ms.gov`), and Vermont's utilities regulator — the old
  `psb.vermont.gov` address is the board's pre-2017 name (Public Service Board); it was renamed
  the Public Utility Commission and now lives at `puc.vermont.gov`.
- **Could not be opened today:** West Virginia's Public Service Commission, `psc.state.wv.us`,
  failed with an unreachable-robots-file error in two tries. It stays "found", not yet checked.
- No overlap with the other two atlas PRs open today: #52 (California remainder, Colorado,
  Connecticut, DC, Delaware) and #72 (the federal-only-matters push-down, the labour/
  utilities/insurance pass for the other 36 states and territories, and a Florida/California/
  Delaware deep dive) — this run picked up exactly the 15 states #72 listed as left over, and
  touches none of the regions or roles either of them changed.

## 2026.12.03-3

- Third checkpoint (`us.json`, now 2026.12.03-3), narrowed at the founder's request to go deep
  on Florida, California and Delaware specifically, covering matters beyond labour, utilities
  and insurance: identity cards, professional licensing, property, courts (small claims and
  probate), banking, securities, tenancy, child care licensing, and boating, plus Florida's
  health coverage and firearm-purchase rules.
- `professional-licence`: a researched requirement added for all three states, each naming the
  real licensing umbrella (Florida's DBPR, California's DCA, Delaware's DPR) and how it actually
  works (most trades go through the umbrella board; some professions, like health care, real
  estate, law and insurance, are licensed by their own separate agency instead).
- Florida: added `own-firearm` (no permit is needed to own a firearm; a background check and
  3-day wait apply to dealer handgun sales) and a `health` agency (the Department of Financial
  Services' consumer guidance on the federal marketplace, since Florida runs no state exchange).
- Two gaps found and left honestly unresolved rather than forced: Florida and Delaware have no
  single state agency for landlord-tenant law (it is pure statute, enforced in the courts) or,
  in Delaware's case, for property assessment (purely county-run across its 3 counties); these
  stay unanswered in the data rather than naming the wrong office.
- Source note: all of this round's new agencies and the `professional-licence` summaries are
  sourced from web search results, not yet a direct, opened-page read — every entry says so and
  is marked `verified: false, found: true`, because Firecrawl is out of credits (next reset
  2026-12-04T09:25 UTC) and WebFetch is failing with an approval-timeout error. Upgrading these
  to a verified, opened-page read is the next pass once one of those tools recovers.
- Net for the three states: Florida's region-level not-started topics down from 25 to 11
  (12 genuinely resolved plus firearm note added to make `own-firearm` valid), California's
  from 22 to 9, Delaware's from 23 to 11. What is left for all three, and will likely stay
  "not started" under the current matching rules, is structural: seven matters (`laws`,
  `benefits-pensions`, `deposit-insurance`, `data-protection`, `competition`, `telecoms`,
  `post`) and the `legal`/`culture` sections are only ever matched at country level, never at
  the region level, regardless of how much region research is done.

## 2026.12.03-2

- Second checkpoint of the same research pass (`us.json`, now 2026.12.03-2): the labour,
  utilities and insurance regulator for 36 states, DC and territories, moving each from
  "named only, no address" or a stale/mismatched address to a checked one.
- Source: two omnibus federal directories (the US Department of Labor's state labor office
  contacts, and the Pennsylvania PUC's national list of utility commissions) plus the NAIC's
  regulator membership list gave starting candidates for all 51 states; each candidate was then
  opened and read directly, not taken on the directory's word alone.
- Corrections found along the way: California's labour page was filed under the wrong agency
  name (the page is the Department of Industrial Relations, not the Labor and Workforce
  Development Agency that sits above it); Utah's utilities regulator was the Division of Public
  Utilities, which only recommends rates — the deciding body is the Public Service Commission of
  Utah; Tennessee's and Alabama's agencies have been renamed since the directories were built.
- 6 of the 108 updated entries could not be opened directly this round (a tool outage, not a
  bad address) and are marked found-but-unverified with a note: Florida's labour agency
  (FloridaCommerce, identified by search only), Idaho's labour department, Illinois' and Iowa's
  utilities commissions, and Ohio's utilities commission and insurance department.
- Also fixed: six `http://` addresses (DC labour, Florida/Hawaii/Illinois/Texas utilities, Utah
  labour and Illinois utilities) that should have been recorded as `https://`.
- Not yet done: the same labour/utilities/insurance check for Louisiana, Maine, Maryland,
  Massachusetts, Michigan, Minnesota, Mississippi, Missouri, Montana, Vermont, Virginia,
  Washington, West Virginia, Wisconsin and Wyoming — attempted this round but blocked by a
  Firecrawl credit outage and a WebFetch rate limit; left for a later pass.

## 2026.12.03-1

- Start of a deep research pass across every US state, DC and territory (`us.json`, now
  2026.12.03-1), at the founder's request. This file-level checkpoint covers the first stage:
  six matters that are run nationally, not by the state, pushed down from the federal entry to
  every region so they stop showing up as unresearched state-by-state work.
- `fly`, `register-aircraft` and `fly-drone`: added to all 51 regions, reusing the already
  verified FAA pages (airman certification, the Aircraft Registry, and drones/UAS) with a note
  that each is run nationally.
- `paraglide`: the federal entry moved from outline to researched. FAA Part 103 (14 CFR
  103.7) says ultralight vehicles, including hang gliders and paragliders, need no
  airworthiness certificate, airman certificate or registration. Added to all 51 regions.
- `climb`: the federal entry moved from outline to researched. The National Park Service's
  climbing-regulations page confirms permits are set park by park (Denali and Mount Rainier
  need one; most climbing areas need none), not by a national or state authority. Added to all
  51 regions.
- `dive`: the federal entry moved from outline to researched. No government agency licenses
  recreational divers; private agencies such as PADI and NAUI certify them. NOAA's page on
  diving in national marine sanctuaries shows a federal site can still require its own permit
  (for example, Cordell Bank). Added to all 51 regions.
- Net: US not-started items down from 1,901 to 1,595. This is the first of several commits in
  this research pass; later commits will cover the found-but-unverified addresses, the
  remaining outline summaries, and state-by-state discovery for the matters that do vary by
  state.

## 2026.11.27-1

- Daily research run of 2026-11-27 (`us.json` only, now 2026.11.27-1). Covers Alabama,
  Arizona, Arkansas and California (part): 46 found addresses opened and checked, plus 4
  insurance-regulator addresses found and checked (Alabama, Arizona, Arkansas and California
  each had an insurance agency named with no URL; all four now have one).
- 25 state requirements moved from `outline` to `researched`, each with a plain-English summary
  read from the office's own page: drive, vote, birth-record and state-tax for Alabama, Arizona,
  Arkansas and California; form-company for Arkansas and California; fish and hunt for Alabama,
  Arizona and Arkansas; carry-concealed for Alabama and Arkansas (with the standard firearms
  note).
- 9 already-researched requirements re-verified on their office's page: boat (Alabama, Arizona,
  Arkansas, California), carry-concealed (Arizona), own-firearm, fish, hunt and carry-concealed
  (California).
- Addresses corrected (the old page moved or renamed): Alabama Department of Revenue and the
  Arkansas Game and Fish Commission's hunting-licence page (www/path changes); Arizona's vital
  records, tax, concealed-weapons-permit and hunting-licence pages (each moved to a new path);
  Arkansas's vital-records and labour pages (www dropped); California's wildlife hunting page
  (www dropped) and its boat/vessel registration page (the old DMV URL now 404s; replaced with
  the DMV's current Boat & Vessel Owners guide).
- Two Alabama agencies moved further than a simple redirect: the Alabama Public Service
  Commission's old `psc.state.al.us` site no longer resolves; its new official site is
  `psc.alabama.gov`. The Alabama Department of Labor has rebranded as the **Alabama Department
  of Workforce**; its site (`adol.alabama.gov`) says it is moving to `workforce.alabama.gov`,
  which this run could not open directly (no live web access in this unattended run), so the
  record points at the page we did open and names the new title. Both are flagged in the pull
  request for the founder to confirm.

## 2026.12.03-1

- Daily research run of 2026-12-03 (`us.json` only, now 2026.12.03-1). California's remaining
  outdoors/firearms entries, plus Colorado, Connecticut, the District of Columbia and Delaware
  in full: 98 agency and requirement addresses opened and moved from "found" to checked, plus
  3 insurance-regulator gaps filled (addresses that had no URL on file): Colorado Division of
  Insurance (doi.colorado.gov), Connecticut Insurance Department (portal.ct.gov/cid) and the
  DC Department of Insurance, Securities and Banking (disb.dc.gov).
- Addresses corrected after a redirect or a dead page: California's boat/vessel registration
  page (the old DMV URL now 404s; moved to its current `register-your-boat-vessel` page);
  Connecticut's Department of Labor (now `portal.ct.gov/dol`) and PURA, the utilities regulator
  (the old `www.ct.gov/PURA/site/default.asp` returns an invalid-URL error; current home is
  `portal.ct.gov/PURA`); DC's Harbor Patrol/boating page (old `/node/201702` now redirects) and
  DC Health Link (now served from the `www` host); Delaware's vital records office (the old
  `dhss.delaware.gov/dhss/dph/ss/vitalstats.html` returns 403 Forbidden; current page is
  `dhss.delaware.gov/dph/ss/vitalstats/`), DMV and voter-registration pages (both redirected to
  a new path), and the Public Service Commission (the old `state.de.us/delpsc/` fails its TLS
  handshake; current site is on the `depsc.delaware.gov` domain).
- Colorado's `boating` role is recorded against Colorado Parks & Wildlife's general site; its
  specific boating section was not opened separately today.

## 2026.12.02-1

- Daily research run of 2026-12-02 (`us.json` only, now 2026.12.02-1). Alabama, Arkansas,
  Arizona and California: 69 agency and requirement addresses opened and moved from "found" to
  checked, plus 4 insurance-regulator gaps filled (addresses that had no URL on file):
  Alabama Department of Insurance (aldoi.gov), Arkansas Insurance Department
  (insurance.arkansas.gov), Arizona Department of Insurance and Financial Institutions
  (difi.az.gov) and California Department of Insurance (insurance.ca.gov).
- Addresses corrected after a redirect or domain move: Alabama Department of Revenue (now with
  `www`), Department of Labor (now `adol.alabama.gov` — see note below) and the Public Service
  Commission (now `psc.alabama.gov` — see below); Arkansas Department of Health vital records
  and Department of Labor and Licensing (both now without `www`); Arizona vital records (now
  `azdhs.gov/director/vital-records/`), Department of Revenue (now without `www`), and the
  Department of Public Safety's concealed-weapons page (new path).
- Arkansas and Arizona fishing licences had been sharing the hunting-licence URL; each state's
  `fish` requirement now points to its own fishing-licence page, read separately.
- New one- or two-sentence summaries, read on the office's own page, for: Alabama birth records,
  state tax and concealed-carry permits; Arkansas birth records; Arizona birth records, voter
  registration, state tax, hunting and fishing licences and concealed-weapons permits; and
  California voter registration. Each one's `status` moved to `researched`.
- **For the founder to confirm:** Alabama's labor department page now redirects to
  `adol.alabama.gov`, which itself says the department is becoming the "Alabama Department of
  Workforce" at `workforce.alabama.gov` — we did not follow that page or rename the entry, since
  it was not opened today.
- The Alabama Public Service Commission's old address, `www.psc.state.al.us`, failed in both
  Firecrawl and WebFetch at first; its new site, `psc.alabama.gov` ("APSC - New Alabama PSC
  Website", already found by PR #40), was opened and confirmed today, closing out Alabama's
  `energy` and `local-services` matters and the `energy-regulator` matrix cell.

## 2026.12.01-1

- Daily research run of 2026-12-01 (`us.json` only, now 2026.12.01-1). 82 addresses opened
  across four states: Alabama, Arkansas, Arizona and California. 81 confirmed the office on
  record; one (Alabama's Public Service Commission) could not be opened, so it stays found,
  not yet checked.
- Addresses corrected after a redirect or a page move: Alabama's Department of Revenue (now
  on `www.`), the Department of Labor (now the Department of Workforce, at `adol.alabama.gov`,
  moving toward `workforce.alabama.gov`); Arkansas's Game and Fish Commission hunting licence
  page and Department of Labor and Licensing (dropped `www.`); Arizona's Vital Records bureau,
  the Corporations Division (now a page naming the division, not the Commission's home page),
  the Department of Revenue (dropped `www.`), the Game and Fish Department's licence page and
  the Department of Public Safety's Concealed Weapons Permit Unit; California's Department of
  Fish and Wildlife hunting page (dropped `www.`) and the DMV's boat/vessel registration page
  (the old URL now 404s; replaced with the current page).
- 82 addresses moved from found (not yet checked) to checked: page opened, across these four
  states' agencies and activity requirements. This also checked 39 regulator matrix cells for
  these states (driving, vehicle, election, business, tax, civil registry, wildlife and labour
  authorities), and resolved the matching matter rows on the research queue.

## 2026.11.26-1

- Daily research run of 2026-11-26 (`us.json` only, now 2026.11.26-1). 27 addresses checked:
  we opened each page that day.
  - 15 US national registries that were found, not yet checked: Unemployment Insurance (DOL),
    NCHS, BJS, HRSA's Area Health Resources Files, BEA, FEMA's National Risk Index, FAA, CMS,
    FRED, Treasury, FVAP, E-Verify, Study in the States, Consular Affairs and the FFIEC BSA/AML
    InfoBase.
  - 7 Alaska agencies: Revenue, Office of Boating Safety, Public Safety, the Consumer Protection
    Unit, Labor and Workforce Development, the Regulatory Commission and Fish and Game.
  - 5 Alaska requirements: state tax, boat, carry concealed, fish and hunt.
- Addresses corrected: FEMA's National Risk Index (the old application is gone; now the
  fema.gov page), HRSA's AHRF and Consular Affairs (redirects), and the Regulatory Commission of
  Alaska (`state.ak.us/rca` now lands on the alaska.gov home page; now `rca.alaska.gov`).
- Alaska state tax and boat are now `researched`, with a summary read on the office's page:
  Alaska has no individual income tax, and the Division of Motor Vehicles registers boats.
- `holds` reworded to match the page for all 15 national registries; CMS and Treasury names no
  longer name a sub-office the page does not show.
- `matters` narrowed so the finder stops sending people to data sources for the wrong matter.
  NCHS, BJS, HRSA's AHRF, BEA, FEMA's National Risk Index and FRED answer no matter (they are
  statistics or data sources; FEMA had been answering firearm licensing). E-Verify answers
  employing people only, and the FFIEC banking only.

## 2026.11.20-9

- **What the research runs learned** (`scripts/learned-merge.mjs`, nine learned files of
  2026-11-20). Existing ids were matched first: 94 authorities were already here, by id, by the
  same address or by role in their state. Added in the atlas's own format:
  - 15 national registries in `us.json` (for example BEA, FEMA, FAA, CMS, FVAP, E-Verify) and 30
    state agencies under their atlas role (`us.json` now 2026.11.20-7);
  - 2 in `fr.json`, 2 in `es.json` and 1 in `it.json` (each now 2026.11.20-5);
  - 3 in `global.json` (the European Central Bank, the Hague Conference and the Court of Justice
    of the EU; now 2026.11.20-3).
- An address is checked only where the research opened that same page; every other new address
  is found, not yet checked (P-236). Each new entry's `source` says which run named it.
- Bodies with no atlas place yet (counties, cities, legislatures, Germany, state aviation
  offices) went to the documents catalogue's `authorities.json` (61). Aggregators and private
  companies were left out: they are sources, not authorities.
- 15 state matches named a different office for the same role, for example California's CDTFA
  where the atlas has the Franchise Tax Board for tax. They point to the existing agency and are
  listed for a person to review.

## 2026.11.20-8

- **Help lines:** Singapore's 995 (SCDF emergency ambulance), checked on its official page, so
  care guides can point to an ambulance number. 26 lines checked in all.

## 2026.11.20-7

- **Help lines** (`help-lines.json`, CZ-33): for each of the 13 countries, the emergency number
  and the official lines for children at risk and for domestic violence, for a crisis page to
  point to. 25 lines checked on an official page on 2026-11-20, one found only in a search
  result (Spain's 016, whose page did not load for our tools). Where we have no verified line of a
  kind, a `gaps` entry says so. Published at `/open/atlas/data/help-lines.json`.

## 2026.11.20-6

- Second research run of 2026-11-20 (`us.json` only). 27 more addresses checked: 11 national
  registries (USPS, USAGov, three FAA pages, two Coast Guard pages, Fish and Wildlife, ATF,
  CISA, Education), 5 national requirements, the two legal sources, the federal holidays
  source, and 4 Alaska requirements with their agencies.
- Requirements now `researched`, with a summary read on the office's page: flying (student
  pilot certificate), aircraft registration, drones, and in Alaska birth records and voting.
  Alaska's company entry stays an outline: the page we opened covers business names, not
  forming an entity.
- Four addresses moved after a redirect: Fish and Wildlife hunting, ATF state laws (now the
  36th edition), Education's About Us and OPM's federal holidays.
- `holds` reworded to match the page for USAGov, Fish and Wildlife, ATF, CISA and Education.
  CISA and Education had a generic type description instead of what the body does.
- Not checked: 7 Alaska addresses (Revenue, boating, public safety, consumer protection,
  labour, utilities, Fish and Game). The pages could not be opened in this run; they stay found.

## 2026.11.20-5

- Research run of 2026-11-20 (`us.json` only). 38 US national addresses that were "found, not
  yet checked" are now checked: we opened each page that day. They answer the first 25 US
  matters on the queue, from identity documents to data protection.
- Three addresses moved: REAL ID now points to TSA's page (`dhs.gov/real-id` redirects there),
  the FDIC to its Deposit Insurance page and the NCUA to its Share Insurance Coverage page.
  The ids stay the same.
- Each checked entry has a `source` that says what the page shows, and what it does not.
- `holds` reworded where the page said something different: the Selective Service (there is
  no draft now), FinCEN (no start year, since the page gives none), NHTSA, USCIS, the FDIC
  and NCUA amounts, and the EEOC, EBSA and air travel complaint entries, which had a generic
  type description instead of what the body does.
- The sources cross-check was rebuilt from the stored snapshots (`sources-import.mjs
  --check`). The eleven "escaped HTML in our name" rows are gone: `places.json` already held
  plain names. High-priority rows went from 16 to 5.

## 2026.11.20-4

- **The regulator matrix** (P-251, `../regulators.ts`): 48 authority types, each with what it
  does and, for 23, the international text that defines the role. Every life area (23) and
  every matter (45, so every activity) maps to the types that regulate it, with a reason;
  diving, climbing and character say plainly that no authority regulates them. Published at
  `/open/atlas/data/matrix.json`.
- Every registry and recognised body now says which types it fills (`types`), with
  `typesNote` where the name does not make it plain. New optional `source` on new entries:
  "Checked:", "Found:" or "Named only:", and where.
- 106 new national entities in all 13 country files (1 checked, 95 found, 10 named only):
  medicines, food safety, labour, cyber security, customs, immigration, elections, consumer,
  pensions, ombudsmen and more. Each was seen in a search result or an official directory on
  2026-11-20; the one checked page is the Department of Labor's list of state labor offices.
- 204 new US state agencies, in every state and DC: 51 consumer protection offices (from the
  USA.gov list), 51 labour offices (from the Department of Labor's list), 51 utility
  commissions (from the Pennsylvania PUC's national list; Pennsylvania itself checked) and 51
  insurance departments (named from the NAIC member list, which gives no address). Where a
  list gave `http`, we record `https`. Older names in the PUC list are kept as `aliases`.
- New registry kind `education`; new agency roles `banking`, `labour`, `consumer`,
  `utilities`, `childcare`. Matters `employ-people`, `banking`, `consumer-finance`,
  `consumer-protection`, `energy` and `local-services` now find those regional roles.
- The research queue now holds every matrix cell that is not checked, for every country and
  every US state (P-252): 12,784 open rows, 11,858 not started.
- National matrix cells, before and after: checked 8 to 9, found 137 to 243, named 112 to
  123, missing 354 to 236 (13 more are run by region). US state cells: found 318 to 470, named 39 to 90, missing 408 to
  204, and 1 checked.
- `upstream-log.json`: the public log of contributions we give back (P-253). Empty today.
- **Fixed:** 12 country names and 3 region names in `places.json` held an escaped `&amp;`
  ("Antigua &amp; Barbuda"). `scripts/atlas-places.mjs` now decodes CLDR's XML entities; the
  file was regenerated from CLDR release 48 and only those 15 names changed. The validator
  now rejects any HTML entity in a place, registry, agency or body name. Found by the sources
  cross-check.
- `atlas:check` now reads the sources cross-check queue (`../sources/queue.json`): it prints
  how many disagreements there are and lists high-priority rows first with `--next`, and the
  report carries them.

## 2026.11.20-3

- New country file: the United Arab Emirates (`ae.json`), with the federation and all seven
  emirates at outline level. 25 national authorities (identity and residency, UAE PASS,
  tax, the Central Bank, the Capital Market Authority, the DFSA and FSRA, health, labour,
  companies, elections, courts and data protection), the legal structure (federal and
  emirate courts, and the common law courts of the DIFC and ADGM) and cultural norms, each
  with its source. 27 addresses were opened today and are checked; 45 are found; 3 unknown.
- The emirates' driving, vehicle and company entries are on the research queue; Dubai
  driving is researched from the RTA's own page.

## 2026.11.20-2

- "Verified" now has one strict meaning (P-236): we opened that exact page on the `checked`
  date and it says what we record. Every address has a new `found` flag for weaker evidence
  (a search result, a page on the same host, an official directory listing). Never both.
- No earlier note records that an exact page was opened, so every address that was
  `verified: true` is now `found: true, verified: false`: 937 in the atlas files (none left
  checked, 338 unknown) and 33 in `../companies/rewards.json` (7 unknown). The daily research
  run checks found addresses first. `scripts/atlas-migrate-found.mjs` made the change.

## 2026.11.20

- New activities: `fly`, `register-aircraft`, `fly-drone`, `paraglide`, `dive`, `sail`,
  `climb`. New matter list for the finder (`matters` in `requirements.ts`).
- New registry kinds (`aviation`, `maritime`, `securities`, `insurance`, `real-estate`,
  `profession`, `courts`, `law`, `data-protection`, `competition`, `consumer`, `telecoms`,
  `energy`, `local`) and agency roles. Four United States registries moved from stretched
  kinds to `aviation` and `maritime`; the ICAO and IMO entries in `global.json` too.
- `bodies.json`: 52 recognised bodies for free flight, diving, boating and sailing,
  climbing, hunting, money and the professions.
- National requirements, legal structure and cultural norms sections for the United
  States, Italy and Spain. Finance, insurance, data, competition and other regulators.
- New country files at outline level: France (18 regions), Canada, Mexico, the
  Netherlands (with Amsterdam), Portugal, Switzerland, Singapore, Hong Kong and Australia.
- `places.json`: 249 countries and 3,590 first-level regions from Unicode CLDR release 48.
- `../companies/rewards.json`: 40 rewards programs with their terms.
- Every file now has a `version`, and every entry a `checked` date.
