# GeoAssets — Engineering Planning v1: Approval Pack

> **For:** the Business Owner (the manager), who approves Engineering Planning and the Technical Specifications before any code is written (DEC-48, DEC-74). **Date:** 2026-12-15. **Status:** prepared; not yet sent. **Formal Arabic copy:** [client-copy-ar/APPROVAL_PACK_v1_AR.md](client-copy-ar/APPROVAL_PACK_v1_AR.md).

## What you are asked to approve

The three levels required by DEC-74, plus the plan:

| Level | Document | Contents |
|---|---|---|
| Project | [TECH_SPEC_PROJECT_v1.md](TECH_SPEC_PROJECT_v1.md) + [12 ADRs](adr/) | Architecture, technology with alternatives, data model, API contract, security, GIS method, performance and test strategy, backup |
| Feature | [FEATURE_DESIGN_v1.md](FEATURE_DESIGN_v1.md) | How each of the 15 approved features is built and tested |
| Task | [TASKS_v1.md](TASKS_v1.md) | 27 tasks with links, tests first and evidence of completion |
| Plan | [EXECUTION_PLAN_v1.md](EXECUTION_PLAN_v1.md) | AI-led workflow, estimates (≈ 4 working days), what is measured, risks |

Nothing here changes a business rule from the approved Business Analysis (DEC-72). Two items need your attention because they touch business scope: item 2 (how DEC-11 applies at sea) and item 13 (a length limit the BA does not set).

## Decisions that need your explicit answer

| # | Item | Our proposal | Effect |
|---|---|---|---|
| 1 | Technology | Web app (React), API (Node.js + Fastify), PostgreSQL + PostGIS, Leaflet map, Docker to run locally — all free and open source | Alternatives compared in ADR-001–004, 007 |
| 2 | Kingdom boundary at sea | Land, islands and the 12-nautical-mile territorial sea (open sources: geoBoundaries + Marine Regions) | DEC-11 allows no exclusion of offshore assets: assets in the territorial sea are accepted, points beyond it refused. Alternatives: land only (refuses all offshore assets) or the exclusive economic zone (much larger, not sovereign territory) |
| 3 | Basemap | OpenStreetMap by default; Esri imagery only if a free account key is provided | No paid service; no asset data sent to the map provider |
| 4 | Passwords and sign-in | 12–128 characters and not equal to the username; no check against lists of leaked passwords (would need an external service or a large list); 5 wrong attempts in 15 min block that username for 15 min; at most 20 sign-in attempts per network address in 15 min; session ends after 60 min idle or 12 h; an Admin's password reset also signs that user out | Values are proposals (DEC-16); 12 characters is the OWASP ASVS minimum. Users behind one shared network address share the 20-attempt limit |
| 5 | First Administrator | Created with a one-off command on the server, no default password; the same command recovers access if all Admins are locked out | DEC-70 |
| 6 | Two people editing one asset | The second save is refused and shows the current data, so nothing is lost silently | BRL-21 |
| 7 | ة / ه in search | Treat them as equal at the end of a word ("حديقه" finds "حديقة"); off until you approve | DEC-71 asked for this study |
| 8 | Asset number | 1, 2, 3… never reused; a gap can appear after a failed save | DEC-19 |
| 9 | Photos | Location and camera metadata removed from uploaded photos | Privacy protection |
| 10 | Performance test conditions | 10,000 assets, 50 accounts, 5 users at once, on a documented laptop; targets 3 s / 2 s | DEC-42, DEC-43 |
| 11 | Backup | Database + photos copy, keep the last 7, restore drill before delivery | DEC-59 |
| 12 | Plan | ≈ 24 h AI work and ≈ 16 h human review over ≈ 4 working days, including a 30 % rework buffer (estimates) | DEC-47 |
| 13 | Category names | At most 100 characters each (Arabic and English), like the asset name | The BA sets no limit for category names |
| 14 | Using the system from a phone | Through HTTPS with a local certificate that is trusted once on the phone; plain HTTP only on the same computer | Protects sign-in over Wi-Fi; device location also needs HTTPS |

**Reply format:** "Approved" for all items, or the item numbers you change.

## After approval
The approval is recorded as a DEC-xx, the Phase 03 gate is run, and implementation starts with task T-01. Product Design's visual review continues in parallel (DEC-48).
