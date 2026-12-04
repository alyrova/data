# US Census Bureau cartographic boundaries, through us-atlas

- **Terms of the boundaries:** works of the US Government. 17 U.S.C. 105(a): "Copyright protection under this title is not
  available for any work of the United States Government." See [us-government-works.md](us-government-works.md). The Census
  Bureau's open data page (<https://census.gov/about/policies/open-gov/open-data.html>, read 4 December 2026) states no separate
  licence. It asks for citation: <https://census.gov/about/policies/citation.html>.
- **Terms of the TopoJSON files:** `us-atlas` (<https://github.com/topojson/us-atlas>) redistributes the 2017 cartographic boundary
  files as TopoJSON under the ISC licence. The ISC text is below.
- **What we took:** simplified state outlines and 25 metro points for the places map, built with `pnpm places:geo`. Held in
  `datasets/places/geo/`. The files name both sources in their `attribution` field.
- **Reuse:** cite the US Census Bureau. Keep the ISC notice if you copy `us-atlas` itself.

## The ISC licence of us-atlas

```text
Copyright 2013-2019 Michael Bostock

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
```
