# ADR-006 — Kingdom boundary: open ADM0 land boundary stored in PostGIS, checked with `ST_Covers`

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

> **Amendment, 2026-12-20 (T-09, DEC-95):** (1) the geoBoundaries SAU ADM0 file is licensed **ODbL 1.0** (it is derived from OpenStreetMap), not CC BY as the Options table assumed; attribution "© OpenStreetMap contributors" is kept with the data. (2) The Marine Regions 12 NM zone starts at the baselines, so the internal waters between the coast and the baselines were in neither file (a point 6 km off Jeddah was refused). **Saudi internal waters from Marine Regions (MRGID 49501, CC BY 4.0) are added to the union.** This implements the approved coverage — internal waters are part of the Kingdom — and does not widen it beyond the territorial sea. Sources, licences and hashes: `data/boundary/SOURCE.md`.

## Context
DEC-11 / BRL-11: a location outside Saudi Arabia cannot be saved; no client boundary file; a suitable source is chosen in Engineering Planning; no extra tolerance and no extra exclusion for coastal or offshore assets.

## Options
| Source | Licence | For | Against |
|---|---|---|---|
| **geoBoundaries gbOpen, SAU ADM0** | Open (per-file licence, CC BY 4.0 family; recorded at import) | Free; country boundary with islands; documented provenance | Not an official Saudi survey product |
| Natural Earth 1:10m admin-0 | Public domain | Simple, tiny file | Coarse coastline (hundreds of metres) — points near the coast misjudged |
| GADM | Non-commercial only | Detailed | Licence unsuitable |
| OpenStreetMap relation | ODbL | Detailed | Must be extracted and maintained ourselves; share-alike obligations |
| Official national boundary (GASTAT / GEOSA) | Unknown for this use | Authoritative | No open file confirmed; would need the BO to provide or approve it |

## Coverage at sea (DEC-11 says: no extra exclusion for coastal or offshore assets)
| Coverage | Includes | Note |
|---|---|---|
| Land only (ADM0) | Mainland and islands | Excludes every offshore asset — an exclusion DEC-11 does not allow |
| **Land + territorial sea (12 nautical miles)** | Mainland, islands, internal waters, territorial sea | The area under the Kingdom's sovereignty; offshore assets near the coast accepted |
| Land + exclusive economic zone | Also the EEZ | Not sovereign territory; much larger area, including far offshore |

## Decision (approved — item 2, DEC-76: a suitable source is enough, no extra precision work)
**Land boundary (geoBoundaries gbOpen SAU ADM0) united with the Saudi territorial sea from Marine Regions "Maritime Boundaries" (CC BY 4.0)**, each stored unchanged (no simplification, no buffer) and merged once at import into one `boundary` row (`ST_Union`, stored as `geography(MultiPolygon,4326)`). The check is `ST_Covers(boundary, point)`, so a point exactly on the line counts as inside. Both files, their licence texts, source URLs, dates and hashes are committed under `data/boundary/` in T-09, after the licences are read and recorded.

## Consequences — for the BO's attention
- Offshore assets inside the internal waters or the territorial sea are accepted; points beyond the territorial sea are refused. If the BO prefers land only or the EEZ, only the imported data changes, not the code.
- Disputed or neutral-zone lines follow the chosen sources and are not adjusted by us.
- An official national boundary can replace these files later by loading a new row; no code changes.
