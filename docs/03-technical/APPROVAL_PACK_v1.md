# GeoAssets — Engineering Planning v1: Approval Pack

> **For:** the Business Owner (the manager), who approves Engineering Planning and the Technical Specifications before any code is written (DEC-48, DEC-74). **Date:** 2026-12-15. **Status:** sent 2026-12-15; **approved by the BO on 2026-12-16** (DEC-90) — answers below. **Formal Arabic copy:** [client-copy-ar/APPROVAL_PACK_v1_AR.md](client-copy-ar/APPROVAL_PACK_v1_AR.md).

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

## BO response (2026-12-16)

The BO approved Engineering Planning and the Technical Specifications at all three levels (DEC-90) and answered every item. The proposals above are kept as sent.

| # | Answer | Change made | DEC |
|---|---|---|---|
| 1 | Approved; no further technology comparisons | — | DEC-75 |
| 2 | Approved; a suitable source is enough, no extra precision | No further boundary work | DEC-76 |
| 3 | OSM or Esri Hybrid; one provider, no switching; nothing paid without approval | OpenStreetMap only; Esri option removed | DEC-77 |
| 4 | Approved; values are engineering's; shared office IPs must not block legitimate users | Per-IP limit counts failures only, 100 / 15 min | DEC-78 |
| 5 | Approved; password not in history or logs; recovery ends old sessions; logged | Hidden prompt only; reset ends sessions; log event | DEC-79 |
| 6 | Approved; keep the user's input with a clear message | Test added | DEC-80 |
| 7 | Approved for search only; not for category uniqueness | Rule switched on; tests added | DEC-81 |
| 8 | Approved; gaps acceptable | — | DEC-82 |
| 9 | Approved; keep orientation and quality; consistent on failure | Quality and orientation test stated | DEC-83 |
| 10 | Approved as an initial scenario, not a maximum; mind growth | Growth note in the project spec §11 | DEC-84 |
| 11 | Approved; not a production policy | — | DEC-85 |
| 12 | Approved; separate time types; check dependencies before parallel runs; calibrate after the first tasks; no separate approval for routine push and merge | Execution plan and AGENTS.md rule 7 updated | DEC-86 |
| 13 | Approved: 100 characters for both names | BA BRL-15 and tests updated | DEC-87 |
| 14 | Approved; document steps and certificate trust; no disabled protections | Phone steps in ADR-012 | DEC-88 |

Product Design: functional direction approved; the visual approval is recorded separately (DEC-89). Before implementation: a peer review of the Technical Specification by Gouda, then the BO's go (DEC-93).
