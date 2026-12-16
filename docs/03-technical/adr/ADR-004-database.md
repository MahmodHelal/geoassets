# ADR-004 — Database: PostgreSQL 17 + PostGIS 3.5

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
Needed queries (methodology/references/gis-engineering.md §8): point inside the Kingdom polygon (BRL-11), same-category assets within 10 m in metres (BRL-12, BRL-13), list/map of up to 10,000 assets with text search and filters (BRL-17, BRL-24), counts for the dashboard (BRL-18), unique and never-reused asset numbers (BRL-06), and safe concurrent writes (BRL-20, BRL-21).

## Options
| Option | For | Against |
|---|---|---|
| **A. PostgreSQL + PostGIS** | `geography` type: distances in metres on the WGS84 ellipsoid (`ST_DWithin`, `ST_Distance`) and `ST_Covers` against the boundary polygon, all inside the database; GiST spatial index; sequences for numbers; transactions; standard, free, runs in Docker | Needs Docker (installed) or a local install |
| B. SQLite, spatial maths in application code | No server; backup is a file copy | Geodesic distance and point-in-polygon become our own code (more custom GIS code = more risk on the core rule); SpatiaLite is awkward to load on Windows |
| C. SQL Server (geography) | Good spatial support | Licence and heavy local setup |
| D. MongoDB (2dsphere) | `$nearSphere` in metres | Weaker relational guarantees for categories in use (BRL-16), uniqueness and transactions across tables |

## Decision
**A.** PostgreSQL 17 with PostGIS 3.5 (official `postgis/postgis` image). The schema is in the [Project Technical Specification §4](../TECH_SPEC_PROJECT_v1.md#4-data-model).

## Consequences
- The spatial rules are answered by PostGIS, while tests compute expected distances independently with GeographicLib (constitution VIII).
- At 10,000 rows, text search uses a plain `LIKE` on a normalized column; an index is added only if the performance test (T-26) shows a need.
