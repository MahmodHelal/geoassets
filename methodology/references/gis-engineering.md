# GIS Engineering Reference

**Status:** Reference v1 (2026-12-14). Project checklist, not a skill. Becomes a custom skill only if evals show agents need one (DEC-08).
**Used by:** AGY (owner, GIS review), Codex (implementation), Claude (spec and gate review).
**Phases:** 01 (questions), 02 (map UX), 03 (ADR and design), 04 (implementation), 05 (GIS testing).
**Upstream references (not installed):** TerraLabAI `gis-data`, `cartography`, `spatial-analysis`, `spatial-sql` — see the [skill register](../skill-selection.md#8-candidates-not-installed--each-needs-review-of-its-skillmd-and-scripts-and-the-human-owners-approval).

> **Nothing here is a decision.** Values such as the duplicate radius, accuracy, CRS and map provider come from BO answers (DEC-xx) or a Phase 03 ADR. Until then they are written as `<pending Q-xx>`.

## 1. Open inputs this reference depends on

| Topic | BO question | Needed by |
|---|---|---|
| How a location is set (GPS, map tap, typed coordinates) | Q-22 | Design |
| Required accuracy | Q-23 | Design, testing |
| Duplicate / nearby-asset rule (radius, same category, warn or block) | Q-24 | Design, API, testing |
| Base map | Q-25 | Design, licensing |
| Coordinate reference system, KSA-GRF17 | Q-26 | ADR |
| Geographic coverage and out-of-area assets | Q-02 | Validation |
| Moving an asset's location | Q-18 | History, duplicates |
| Geometry type (point only?) | Q-19 | Data model |
| Data classification of locations | Q-37 | Security, hosting |
| Map at 10,000 assets | Q-34 | Performance |

## 2. Coordinates and CRS

Keep three decisions separate (constitution principle VIII):

| Decision | Default to evaluate | Decided in |
|---|---|---|
| **Exchange CRS** (API, GeoJSON, import/export) | WGS84 / EPSG:4326 — GeoJSON (RFC 7946) requires it | Phase 03 ADR (confirm) |
| **Storage CRS** | Options: geographic (lon/lat) vs. a projected/national CRS; consider KSA-GRF17 if the BO requires it | Phase 03 ADR |
| **Distance method** | Geodesic (ellipsoid) or a geography type in meters; never planar distance on degrees | Phase 03 ADR |

Rules that apply whatever is chosen:
- **Axis order:** GeoJSON and most web APIs use `[lon, lat]`; many UIs and GPS readouts show `lat, lon`. Name fields explicitly (`latitude`, `longitude`) at the UI/API boundary and test both orders.
- **Ranges:** latitude −90…90, longitude −180…180. Then a project bounding box (Saudi Arabia, or the BO's area from Q-02). A point near `0,0` or with swapped values falling outside the box is a defect signal.
- **Precision:** store enough decimals for the agreed accuracy (6 decimals ≈ 0.1 m). Don't round on display in a way that changes saved values.
- **Transformations:** if storage ≠ exchange CRS, transform in one place only, with a test that round-trips a known point.

## 3. Location accuracy

- Record the device accuracy (meters) with each GPS capture if location is captured by GPS (Q-22/Q-23).
- Decide (BO): warn or block when accuracy is worse than `<pending Q-23>`.
- Let the user adjust the pin after GPS capture; keep which method set the final point (GPS / map / typed).
- Handle: permission denied, no GPS fix, timeout, indoor low accuracy.

## 4. Nearby-asset (duplicate) detection

Design questions to settle in the spec, after Q-24:

| Aspect | To decide |
|---|---|
| Radius | `<pending Q-24>` meters, inclusive (`≤`) or exclusive (`<`) |
| Matching | Distance only, or distance + same category, + similar name? |
| Action | Warn and allow, require confirmation, or block |
| Edit | When editing an asset, **exclude the asset itself** from the check |
| Move | Moving an asset re-runs the check at the new location |
| Concurrency | Two users saving nearby assets at the same moment: both pass the check — acceptable, or needs a server-side recheck/lock? |
| Deleted assets | Included or excluded from the check (depends on Q-17) |
| Where enforced | On the server (the client check is only a convenience) |

## 5. Map rendering and UX (Phase 02)

- Markers must stay legible at 10,000 assets: clustering or viewport-based loading (decide in design/ADR).
- Status is shown by shape/icon + color + label, never color alone (Q-28, accessibility).
- Legend, zoom and selection. A list view next to the map only if the BO chooses it (Q-46).
- RTL: mirror the UI around the map, never the map itself, its north arrow, scale or coordinates.
- States: map loading, map failed to load (network/provider), no assets, location permission denied.
- Attribution required by the map provider is always visible.

## 6. Map provider and licensing

For each candidate base map (Q-25) record: license and attribution, usage limits/quota, API key handling (no key in the public repo), terms for government data, offline/caching rules, and Arabic place-name support. Load testing must never hit an external map provider.

## 7. Data and security

- Location of utility assets may be sensitive (Q-37): decide who can see exact coordinates and whether export is allowed.
- Validate coordinates on the server; always reject non-numeric and out-of-range values. Values outside the organization's area are rejected, warned about or allowed according to the BO's answer to Q-02b.
- Photos may carry EXIF GPS data: decide whether to keep, use or strip it.

## 8. Spatial indexing and queries (Phase 03–04)

- Queries needed: assets in viewport (bounding box), nearby assets within radius, filter by category/status combined with location.
- Use a spatial index on the location column if the chosen database supports it; measure with 10,000 synthetic assets.
- Candidate technologies (PostGIS `geography` + `ST_DWithin`, SQLite/SpatiaLite, SQL Server geography, in-app computation) are compared in the ADR — none is pre-selected.

## 9. GIS test design (Phase 05)

Expected results are computed **independently** of the application code (a reference geodesic calculation, e.g. a known library or published distances), never by calling the code under test.

| Area | Cases |
|---|---|
| Radius boundary | Distances just below, exactly at, and just above the radius (e.g. R−0.01 m, R, R+0.01 m), and well outside |
| Same location | Two different assets at identical coordinates; same category vs different category |
| Self-exclusion | Edit an asset without moving it → no warning about itself |
| Move | Move an asset next to another → warning at the new place |
| Axis order | Swapped lat/lon in UI, API and import |
| Ranges | ±90/±180 limits, just outside them, outside the project area |
| Precision | Values with many decimals saved and read back unchanged |
| Accuracy | GPS accuracy better/worse than the threshold |
| Concurrency | Two near-simultaneous saves within the radius |
| Rendering | 10,000 assets: map stays usable; clustering/selection correct |
| RTL | Map not mirrored; coordinates displayed left-to-right |

## 10. Gate checklist

- [ ] Q-22…Q-26 answered and recorded as DEC-xx (or explicitly deferred by the BO)
- [ ] ADR covers exchange CRS, storage CRS, distance method, spatial index, map provider
- [ ] Duplicate rule fully specified (§4 table) with acceptance criteria
- [ ] Map states and RTL behaviour in the design
- [ ] GIS test cases (§9) linked to their F-xx
