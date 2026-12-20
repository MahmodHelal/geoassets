# Kingdom boundary data — sources and licences

Used by migration `apps/api/src/db/migrations/002_boundary.ts` (T-09, ADR-006, BRL-11). The three files are stored **unchanged**: no simplification, no buffer, no edit. At import, their geometries are united (`ST_Union`) into one `boundary` row named `kingdom`, as `geography(MultiPolygon, 4326)`. All three files are GeoJSON, WGS84, in longitude/latitude order (checked on the first vertex of each file).

Downloaded on **2026-12-20** with the Human Owner's approval (DEC-95).

| File | What it is | Source | Licence | Size (bytes) | SHA-256 |
|---|---|---|---|---|---|
| `geoBoundaries-SAU-ADM0.geojson` | Land boundary of Saudi Arabia with islands (ADM0, 1 feature, MultiPolygon) | geoBoundaries gbOpen, boundary ID `SAU-ADM0-44563762`, build date 2026-11-06, source data updated 2023-01-19, year represented 2017. Underlying source: OpenStreetMap, Wambacher. Metadata: <https://www.geoboundaries.org/api/current/gbOpen/SAU/ADM0/>. File: <https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/SAU/ADM0/geoBoundaries-SAU-ADM0.geojson> | **Open Data Commons Open Database License (ODbL) 1.0** (<https://opendatacommons.org/licenses/odbl/1-0/>), per the geoBoundaries metadata; licence source <https://www.openstreetmap.org/copyright> | 3,047,680 | `ffb1fd510dde8866edfe0a15540c5a07be4acceda9171a792de4a86a605a3703` |
| `marineregions-SAU-internal-waters.geojson` | Saudi Arabian Internal Waters (MRGID 49501, 1 feature, MultiPolygon, ≈ 74,251 km²): the waters between the coast and the baselines | Marine Regions, Flanders Marine Institute (VLIZ), WFS layer `MarineRegions:eez_internal_waters`, filter `iso_ter1='SAU'`: <https://geo.vliz.be/geoserver/MarineRegions/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=MarineRegions:eez_internal_waters&outputFormat=application/json&cql_filter=iso_ter1='SAU'> | **CC BY 4.0** (<https://creativecommons.org/licenses/by/4.0/>), per <https://www.marineregions.org/disclaimer.php> | 390,607 | `cd833d2ff706cd8a1fa6c216d369a99b8420642db774079be7c6038aefc8642d` |
| `marineregions-SAU-12nm.geojson` | Saudi Arabian 12 NM territorial sea (MRGID 49079, 1 feature, MultiPolygon, ≈ 47,333 km²), measured from the baselines | Marine Regions, VLIZ, WFS layer `MarineRegions:eez_12nm`, filter `iso_ter1='SAU'`: <https://geo.vliz.be/geoserver/MarineRegions/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=MarineRegions:eez_12nm&outputFormat=application/json&cql_filter=iso_ter1='SAU'> | **CC BY 4.0**, as above | 162,056 | `ac929f40b38a52d3cd980a38564bebcec756c549e29aeceb325a2b5897b58d3e` |

## Attribution (required)

- Land boundary: **© OpenStreetMap contributors**, available under the Open Database License; distributed by geoBoundaries (William & Mary geoLab), gbOpen.
- Sea areas: **Flanders Marine Institute (2026): MarineRegions.org. Available online at www.marineregions.org. Consulted on 2026-12-20.**

## What the licences ask of this project

- **ODbL 1.0 (land):** keep the attribution and this licence notice with the data. The `boundary` row is a derived database; the files, the import code and the method are published in this repository, which covers the share-alike condition for anyone who receives the data from us.
- **CC BY 4.0 (sea):** keep the attribution above and say that the files are unchanged; the united boundary row is an adaptation (union of the three areas).
- **Marine Regions' request:** Marine Regions asks users not to offer its products for download elsewhere, and to point to marineregions.org for the latest version. Its disclaimer also says that the CC licence prevails over its other provisions. The Human Owner chose to keep the two files in this repository (DEC-95, option A) so that the build and CI work offline and reproducibly. **For the latest data, use <https://www.marineregions.org>**, not these copies.
- **Terms of use:** neither source is an official Saudi survey product, and Marine Regions states that its data has no legal value and expresses no opinion on borders. The boundary check is an input rule for this system, not a legal statement (ADR-006).

## Replacing the data

Download the new files, record them in this table, and add a new migration that replaces the `kingdom` row. Do not edit `002_boundary.ts` once it has run anywhere.
