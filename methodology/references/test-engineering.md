# Test Engineering Reference

**Status:** Reference v1 (2026-12-14). Lightweight project workflow, not a skill. It may become a `geoassets-test-engineering` skill if evals show agents need one (DEC-08).
**Based on:** ISTQB test-design techniques and risk-based testing; ideas from BMAD TEA (test design, NFR evidence, trace) used as a reference only, not installed.
**Used by:** Human Owner (QA lead), AGY (exploratory, browser, accessibility, GIS), Codex (automation, unit/integration/API), Claude (review, traceability, gates).

> **G11:** the full Test / Quality Matrix is deferred. This file defines *how* we will test. The detailed plan and cases are written in Phase 03 (strategy) and Phase 05 (cases), only from approved requirements.

## 1. Workflow

| # | Step | Phase | Output |
|---|---|---|---|
| 1 | Static review of requirements: ambiguity, testability, missing acceptance criteria | 01 | Comments → BO questions |
| 2 | Risk assessment per feature (likelihood × impact) | 03 | Risk table in the test strategy |
| 3 | Test strategy: levels, types, tools, environments, test data, entry/exit criteria | 03 | `docs/03-technical/test-strategy.md` |
| 4 | Test design: techniques per feature (§3) | 03–05 | `TC-xx` linked to `F-xx` |
| 5 | Unit and integration tests written before code | 04 | Tests in the codebase |
| 6 | Execution: automated + manual + exploratory | 05 | Execution log with evidence |
| 7 | Defects reported | 05 | `B-xx` (§5) |
| 8 | Fix verification (retest) and regression | 05 | Updated status + evidence |
| 9 | Completion: coverage, open bugs, residual risk, recommendation | 05→06 | `docs/05-quality/test-report.md` |

## 2. Risk-based priority

Score each feature 1–3 for **impact** (data loss, wrong location, security, blocked field work) and **likelihood** (complexity, new technology, unclear rule). Priority = impact × likelihood.

Likely high-risk areas for GeoAssets (to be confirmed after the BO answers): duplicate detection and coordinates, role permissions (Admin vs Viewer, server-side), asset create/edit/delete and history, photo upload, RTL/LTR on mobile, map performance at 10,000 assets.

High-risk → more techniques, automation and negative cases. Low-risk → smoke coverage.

## 3. Test design techniques (pick per feature)

| Technique | Use in GeoAssets |
|---|---|
| Equivalence partitioning | Field values (valid/invalid category, status, text lengths) |
| Boundary value analysis | Radius, accuracy threshold, coordinate ranges, field lengths, file size, page size |
| Decision tables | Role × action permissions; duplicate rule (distance × category × action) |
| State transitions | Asset status changes and allowed transitions (Q-15/Q-16); deleted/restored (Q-17) |
| Use-case / scenario | End-to-end flows: register in the field, review on the dashboard |
| Error guessing / exploratory | Network loss, GPS denied, double submit, back button, long Arabic names |
| Pairwise (if needed) | Browser × language × device combinations |

## 4. Test levels and types

| Type | Tool / method (final choice in Phase 03) | Owner |
|---|---|---|
| Static (requirements, design review) | Review against BR/DEC | Claude + Human Owner |
| Unit | Stack-native framework | Codex |
| Integration (API + database) | Stack-native, real test database | Codex |
| API and contract | Postman / Playwright API; contract checked against OpenAPI | Codex, Claude |
| End-to-end | Playwright Test (TypeScript) | Codex + Human Owner |
| Exploratory | playwright-cli + manual charters | AGY + Human Owner |
| GIS correctness | Cases in [gis-engineering.md](gis-engineering.md) §9 | AGY |
| Security | OWASP ASVS-selected requirements; RBAC and object-access tests; upload tests | Codex + AGY |
| Accessibility | axe in Playwright + manual keyboard/focus/screen-reader checks | AGY |
| Localization / RTL | Arabic and English, mirrored layout, numbers and dates | AGY |
| Responsive | Playwright viewports (mobile, tablet, desktop) | AGY |
| Performance | k6 or JMeter with agreed workload and thresholds (Q-33/Q-34) | Codex |
| Data integrity / recovery | DB constraints, backup and restore | Codex |
| Regression | Risk-based subset, automated where possible | Codex + AGY |
| UAT | BO acceptance scenarios (Q-41) | Business Owner |

Not every type gets the same depth: the risk table decides.

**Performance note:** "50 users" (BR-7) is not "50 concurrent users". Define the workload (Q-33/Q-34) before writing thresholds. Scenarios: map load with 10,000 assets, search/filter, nearby-asset check, concurrent registration, dashboard, photo upload. Run against a local/test environment only; never against external map providers.

## 5. Records

**Test case `TC-xx`:** ID · F-xx (and BR/DEC) · priority · technique · preconditions · test data · steps · expected result · actual result · status · evidence link.

**Bug `B-xx`:** ID · title · TC-xx / F-xx · environment (browser, device, language, build) · steps · expected · actual · severity · evidence (screenshot or API request/response) · status · retest result.

**Severity:**
| Severity | Meaning |
|---|---|
| Critical | Data loss or corruption, security breach, system unusable, wrong asset location saved |
| High | A core feature fails with no reasonable workaround |
| Medium | Feature works with a workaround, or wrong behaviour in a secondary path |
| Low | Cosmetic, wording, minor layout |

**Open-bug policy (constitution):** no open Critical or High at QA exit or release unless the Human Owner accepts each in writing as a DEC-xx with a workaround.

## 6. Test data

Synthetic only (no real asset locations). A seed set of 10,000 assets spread over the agreed area with all categories and statuses, plus hand-made edge records: same coordinates, boundary distances, long Arabic/English names, missing optional fields.

## 7. Entry and exit criteria (defaults, confirmed in the strategy)

- **Entry to Phase 05:** build runs from a clean install; unit/integration tests green; test data loaded.
- **Exit:** every approved F-xx has at least one executed TC-xx; all high-risk TCs pass; open-bug policy met; evidence stored; test report written with residual risks.

## 8. Rules for agents

- Tests come from approved requirements; a test may not invent a business rule.
- An AI review or a generated test that was not run is not evidence.
- Expected results for calculations (distances, counts) are computed independently of the code under test.
- Report what failed with its evidence; never mark a test passed from a report alone.
