# ADR-005 — Coordinates: WGS84 exchange, `geography(Point, 4326)` storage, geodesic distance in metres

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
DEC-35 / BRL-13: WGS84 for exchange; storage, distance method and spatial validation are engineering decisions; calculations correct in metres. Constitution VIII: keep exchange CRS, storage CRS and distance method separate.

## Options
| Decision | Options | Choice and reason |
|---|---|---|
| Exchange | WGS84 (EPSG:4326) lon/lat · a projected CRS | **WGS84**, with explicit field names `latitude` and `longitude` in the API (never an unnamed `[x, y]` pair), so axis order cannot be swapped silently |
| Storage | `geography(Point,4326)` · `geometry(Point, UTM zone)` · two numeric columns | **`geography(Point,4326)`**: same CRS as exchange (no transformation step to get wrong); Saudi Arabia spans UTM zones 36–40, so a single projected CRS would distort distances at the edges |
| Distance | Ellipsoidal geodesic (`geography`) · spherical · planar on degrees | **Ellipsoidal**: `ST_DWithin(a, b, 10)` on `geography` uses the WGS84 spheroid and is inclusive (≤ 10 m), matching BRL-12. Planar degree maths is forbidden |
| Precision | — | Coordinates are accepted with up to 7 decimals (≈ 1 cm) and returned unchanged; latitude −90…90 and longitude −180…180 are checked before the boundary check |

## Decision
As in the table. The nearby query is `deleted_at IS NULL AND category_id = $c AND id <> $self AND ST_DWithin(location, $p, 10)`, ordered by `ST_Distance`.

## Consequences
- Tests generate points at 9.99 m, 10.00 m and 10.01 m with GeographicLib's direct geodesic problem and check the warning independently of the application code (GIS reference §9).
- "Exactly 10 m" relies on floating-point distance; if the 10.00 m case proves unstable, it is reported as a finding — no hidden tolerance is added.
- Two Administrators saving nearby assets at the same moment may both pass the check. The rule is a warning, not a constraint, so no lock is added; this is listed as a known behaviour.
