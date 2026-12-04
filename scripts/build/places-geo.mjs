#!/usr/bin/env node
/**
 * @purpose Build the map geometry for the places data: one SVG path per region for the
 *          server-drawn maps, a small GeoJSON of the same regions for the interactive map, and
 *          a projected point per metro area. Writes datasets/places/geo/<country>.json and
 *          datasets/places/geo/<country>-regions.geojson.
 * @why     The maps draw our own layers, never third-party tiles (ADR-0016). Shapes are made
 *          once, here, so no page projects geometry at request time and the browser gets a
 *          small file. Every shape is keyed by the place id the places data uses (ISO 3166-2 for
 *          a region, msa-<CBSA> for a US metro), so a new country is a new entry in `countries`
 *          below with its own boundary source and projection.
 *
 * Sources (United States):
 * - States: the `us-atlas` package (ISC), a TopoJSON copy of the Census Bureau's cartographic
 *   boundary files, 2017 edition. US government work, not under copyright (17 U.S.C. 105).
 * - Metro points: the Census Bureau's internal point (INTPTLAT, INTPTLON) of each CBSA, recorded
 *   in datasets/places/geo/us-points.json with its source URL and checked date. A metro
 *   without a recorded point is listed beside the map, never placed by guess.
 *
 * Usage:
 *   pnpm places:geo
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { presimplify, quantile, simplify } from "topojson-simplify";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const geoDir = path.join(root, "datasets/places/geo");
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const require = createRequire(import.meta.url);

/** Round every number in an SVG path: to `step` units on a 975-wide map. Smaller, and as crisp. */
const tidy = (d, step = 0.1) =>
  d.replace(/-?\d+(\.\d+)?/g, (n) => String(Math.round(Number(n) / step) / Math.round(1 / step)));

/** Round a lon/lat ring to 3 decimals (about 100 m), and drop repeated points. */
function roundCoords(coords, depth) {
  if (depth === 0) {
    const out = [];
    for (const [x, y] of coords) {
      const p = [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
      const last = out.at(-1);
      if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
    }
    return out;
  }
  return coords.map((c) => roundCoords(c, depth - 1));
}

const countries = {
  us: {
    name: "United States",
    /** The projection the SVG maps use. The projected TopoJSON was made with this same one. */
    projection: { name: "geoAlbersUsa", scale: 1300, translate: [487.5, 305], width: 975, height: 610 },
    project: () => geoAlbersUsa().scale(1300).translate([487.5, 305]),
    /** The credit shown on every map. */
    credit: {
      name: "US Census Bureau",
      url: "https://www.census.gov/geographies/mapping-files/time-series/geo/carto-boundary-file.html",
    },
    attribution: [
      {
        name: "US Census Bureau, cartographic boundary files (2017)",
        url: "https://www.census.gov/geographies/mapping-files/time-series/geo/carto-boundary-file.html",
        licence: "US government work, not under copyright (17 U.S.C. 105)",
      },
      {
        name: "us-atlas (TopoJSON redistribution)",
        url: "https://github.com/topojson/us-atlas",
        licence: "ISC",
      },
    ],
    regions() {
      const atlas = read(path.join(root, "datasets/atlas/us.json"));
      const byName = new Map(atlas.regions.map((r) => [r.name, r.code]));
      const idOf = (name) => byName.get(name) ?? null;
      const projected = read(require.resolve("us-atlas/states-albers-10m.json"));
      const plain = read(require.resolve("us-atlas/states-10m.json"));
      // Two levels for the SVG: `d` for a full-width map, `lite` for small multiples and locators.
      const at = (q) => {
        const pre = presimplify(structuredClone(projected));
        const t = simplify(pre, quantile(pre, q));
        return feature(t, t.objects.states).features;
      };
      const svg = at(0.6);
      const lite = new Map(at(0.3).map((f) => [f.properties.name, f]));
      // The interactive map gets a lighter version: it is fetched, so every kilobyte counts.
      const pre = presimplify(plain);
      const light = simplify(pre, quantile(pre, 0.25));
      const geo = feature(light, light.objects.states).features;
      return { svg, lite, geo, idOf, nameOf: (f) => f.properties.name };
    },
  },
};

for (const [country, c] of Object.entries(countries)) {
  const { svg, lite, geo, idOf, nameOf } = c.regions();
  const path2d = geoPath();
  const shapes = {};
  const skipped = [];
  for (const f of svg) {
    const id = idOf(nameOf(f));
    if (!id) {
      skipped.push(nameOf(f));
      continue;
    }
    const [x, y] = path2d.centroid(f);
    const [[x0, y0], [x1, y1]] = path2d.bounds(f);
    shapes[id] = {
      name: nameOf(f),
      d: tidy(path2d(f), 0.5),
      lite: tidy(path2d(lite.get(nameOf(f)) ?? f), 1),
      centroid: [Math.round(x * 10) / 10, Math.round(y * 10) / 10],
      box: [x0, y0, x1, y1].map((n) => Math.round(n * 10) / 10),
    };
  }

  const project = c.project();
  const recorded = read(path.join(geoDir, `${country}-points.json`));
  const points = {};
  for (const [id, p] of Object.entries(recorded.points)) {
    const xy = project([p.lon, p.lat]);
    if (!xy) throw new Error(`${id}: the projection cannot place ${p.lat}, ${p.lon}`);
    points[id] = { ...p, x: Math.round(xy[0] * 10) / 10, y: Math.round(xy[1] * 10) / 10 };
  }

  const out = {
    format: "alyrova-places-geo/1",
    country,
    name: c.name,
    projection: c.projection,
    credit: c.credit,
    attribution: c.attribution,
    note: "Built by scripts/places-geo.mjs. Do not edit by hand.",
    skipped,
    shapes: Object.fromEntries(Object.entries(shapes).sort(([a], [b]) => a.localeCompare(b))),
    points,
  };
  writeFileSync(path.join(geoDir, `${country}.json`), `${JSON.stringify(out)}\n`);

  // The interactive map's layer: lon/lat, with Alaska's far islands moved west of 180° so the
  // state draws in one piece on a flat map.
  const features = geo
    .map((f) => {
      const id = idOf(nameOf(f));
      if (!id) return null;
      const g = f.geometry;
      const depth = g.type === "Polygon" ? 1 : 2;
      let coords = roundCoords(g.coordinates, depth);
      if (id === "US-AK") {
        const shift = (cs, d) =>
          d === 0 ? cs.map(([x, y]) => [x > 0 ? x - 360 : x, y]) : cs.map((r) => shift(r, d - 1));
        coords = shift(coords, depth);
      }
      return {
        type: "Feature",
        id,
        properties: { id, name: nameOf(f) },
        geometry: { type: g.type, coordinates: coords },
      };
    })
    .filter(Boolean);
  const geojson = { type: "FeatureCollection", features };
  writeFileSync(path.join(geoDir, `${country}-regions.geojson`), JSON.stringify(geojson));
  console.log(
    `${country}: ${Object.keys(shapes).length} shapes, ${Object.keys(points).length} points, skipped: ${skipped.join(", ") || "none"}`,
  );
}
