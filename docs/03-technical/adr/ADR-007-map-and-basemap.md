# ADR-007 — Map: Leaflet + Leaflet.markercluster; OpenStreetMap tiles (one provider)

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
DEC-34 / NFR-11: library and basemap chosen in Engineering Planning; no paid service without approval; avoid sending asset data to external services; Esri Hybrid acceptable. DEC-37 / AC-08.4: 10,000 assets usable, status not by color alone. Phase 05 must test the map with Playwright.

## Options — library
| Option | For | Against |
|---|---|---|
| **A. Leaflet 1.9 + Leaflet.markercluster** | Small, stable, free (BSD-2); markers are DOM elements → Playwright can find, click and check them by status label; clustering with chunked loading handles 10,000 points; mirrors nothing in RTL | Raster rendering; very large datasets (100k+) would need another approach |
| B. MapLibre GL JS | WebGL vector rendering, native clustering, very large datasets | Markers drawn on canvas → E2E tests cannot see individual assets without extra hooks; steeper styling for status shapes |
| C. OpenLayers | Complete GIS toolkit | Heavier API for our small needs |
| D. ArcGIS Maps SDK for JS | Esri basemaps built in | Proprietary SDK, API key and terms; more than needed |

## Options — basemap
| Option | Cost | Note |
|---|---|---|
| **OpenStreetMap standard tiles** (default) | Free, no key | Attribution shown; tile usage policy allows light use — fine for local delivery and demo, not for heavy production |
| Esri World Imagery + labels ("Hybrid") | Free tier needs an ArcGIS account and key | Allowed by the BO (DEC-77) but not used: one provider only, no switching mechanism |

## Decision
Library **A**. Status icons are the Phase 02 shapes (circle, triangle, square) as `divIcon`s whose `html` is a DOM element built with `document.createElement`, a constant SVG and `setAttribute('aria-label', …)` — asset names are never put into an HTML string, because Leaflet inserts HTML strings without React's escaping. Basemap: **OpenStreetMap only** (DEC-77: one provider, no switching mechanism, no account or key). The tile URL is a setting (`MAP_TILE_URL`, default OSM) only so tests can point at a local blank tile server. Tile requests send only tile coordinates; no asset data leaves the system (BRL-22). Load and E2E tests replace tiles with a local blank tile server, so tests never hit a provider (GIS reference §6).

## Consequences
- If 10,000 markers prove slow on a mid-range phone in T-26, the fallback is canvas-rendered markers in the same library, measured before switching.
- The map attribution is always visible; the map is never mirrored in RTL.
