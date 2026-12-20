# GeoAssets — AI-Led Execution Plan v1

> **Status:** v1, **approved by the BO on 2026-12-16 (DEC-86, DEC-90)**; started on 2026-12-20 after the peer review and the BO's go (DEC-93, DEC-94). Values below are **estimates** unless marked measured; actuals are recorded during Phase 04 in `docs/time-log.md` and `docs/ai-usage-log.md`.

## 1. Who does what

| Role | Work | Rule |
|---|---|---|
| Claude (orchestrator) | Briefs each task from [TASKS_v1.md](TASKS_v1.md), dispatches it, reviews the diff against the task, re-runs the tests, writes small tasks itself (T-06, T-14), integrates and commits | Only integrator (AGENTS.md §5) |
| Codex (implementer) | Implements tasks T-01–T-27 on a task branch through `codex-delegate`; writes tests first | Never commits or pushes; read-only reviews in phases 01–03 |
| Antigravity | Phase 05 browser testing on real browsers; optional second pair of eyes on UI tasks only when a UI defect pattern repeats | Only where it adds value (DEC-74) |
| Human Owner | Reviews PRs where judgment is needed (diff summary, tests, screenshots), downloads the boundary file (T-09), decides anything outside the approved scope | Routine pushes and merges inside the approved scope need no separate approval (DEC-86, AGENTS.md rule 7) |

## 2. Workflow per task

1. Claude writes the brief: task text + linked spec sections + the exact test commands (no other context needed).
2. Codex runs: tests first (failing), code, tests green, report with commands and output.
3. Claude review: scope vs task, rules vs BA, re-run `npm run lint && npm run typecheck && npm test` (+ E2E for UI), check the authorization matrix, UI screenshots in AR/EN × phone/desktop.
4. Rework (same Codex session) only for real findings; each loop is counted.
5. Commit, push, PR, CI green → merge. Routine work inside the approved scope needs no separate approval (DEC-86); the Human Owner is asked only for decisions outside it or when a review finds a scope question.

## 3. Schedule (estimate)

| Wave | Tasks | AI time | Human time | Calendar (with reviews and waiting) |
|---|---|---|---|---|
| 1 Foundation | T-01–T-04 | 2 h 30 min | 1 h 40 min | Day 1 |
| 2 Server | T-05–T-14 | 6 h 45 min | 4 h 35 min | Days 1–2 |
| 3 Web | T-15–T-23 | 6 h 40 min | 4 h 00 min | Days 2–3 |
| 4 Quality and delivery | T-24–T-27 | 2 h 50 min | 1 h 50 min | Day 4 |
| Rework buffer (+30 %) | — | 5 h 40 min | 3 h 40 min | spread |
| **Total** | 27 tasks | **≈ 24 h 25 min** | **≈ 15 h 45 min** | **≈ 4 working days** |

The buffer is a planning assumption, not a measured rate.

**Calibration after wave 1 (measured 2026-12-20, DEC-86):**

| Task | Estimate AI / Human | Measured AI execution | Measured AI review | Elapsed (brief → merge) |
|---|---|---|---|---|
| T-01 | 30 / 20 min | 9 min 31 s (Codex) | ≈ 4 min | ≈ 25 min |
| T-02 | 40 / 25 min | 9 min 11 s (Codex) | ≈ 6 min | ≈ 16 min (parallel with T-03) |
| T-03 | 35 / 25 min | 8 min 33 s (Codex) | ≈ 3 min | ≈ 14 min (parallel with T-02) |
| T-04 | 45 / 30 min | ≈ 12 min (Claude; Codex usage limit reached) | included | ≈ 20 min + CI |
| **Wave 1** | **2 h 30 min / 1 h 40 min** | **≈ 40 min** | **≈ 13 min** | **≈ 1 h 15 min** |

Measured AI time was about 0.3 of the estimate. Wave 1 is mostly scaffolding; waves 2–4 carry business rules, GIS tests and UI screenshots, so their AI estimates are scaled by **0.5** (not 0.3) and the human-review estimates are kept until wave 2 gives a measured Human Active Time (not recorded in wave 1). Revised AI totals: wave 2 ≈ 3 h 25 min, wave 3 ≈ 3 h 20 min, wave 4 ≈ 1 h 25 min. Recalibrate again after wave 2. **Calibration (DEC-86):** after wave 1, the estimates for waves 2–4 are recomputed from wave 1's measured times and the change is recorded here. **Before any parallel run:** check that the tasks share no files, that none needs another's result, and that the TASKS dependency diagram allows it. Parallel waves (TASKS "Order") can shorten calendar time when Codex runs two independent tasks while Claude reviews a third. F-14/F-15 (T-20, Could) are dropped first if time is short.

## 4. What is measured per task

| Measure | Source | Kind |
|---|---|---|
| Human Active Time | Human Owner's own record (time actually spent, not waiting) | Measured or estimated (marked) |
| AI Execution Time | relay `result.json` duration of implementation runs | Measured |
| AI Review Time | Claude's review and any independent review run | Measured (session timestamps) |
| Machine Time | tests, builds, CI, performance runs | Measured (runner output) |
| Total (elapsed) time | task start to merge | Measured |
| Tests added / passing | test runner output | Measured |
| Review findings (by severity) and rework loops | PR review notes | Measured |
| Defects found later that trace to the task (`B-xx`) | Phase 05 | Measured |
| Tokens / cost | Codex `result.json` token usage where reported; otherwise not available per run (subscriptions) | Measured where available — never invented |
| Benefit of method, skills and agents | per wave: what a skill or second agent caught or saved vs its cost | Assessed from the measures above (DEC-86, DEC-92) |

## 5. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| Boundary licence unsuitable | T-09 blocked | Natural Earth fallback for development only, flagged; ask the BO |
| 10,000 markers slow on phones | NFR-01 missed | Measured in T-26; canvas markers fallback (ADR-007) |
| Exactly-10 m floating-point edge | Flaky test | Reported as a finding, no hidden tolerance (ADR-005) |
| Safari / iPhone specifics (HEIC, geolocation over HTTP) | F-14/F-15 gaps | Documented limits; tested on a real device in Phase 05 |
| AI invents behaviour not in the spec | Scope creep | Tasks forbid it; Claude review checks against BA; matrix and AC-named tests |
| Docker not available on a reviewer's machine | Cannot run | Native-run instructions as a fallback (Node 24 + PostGIS) |
| Codex subscription usage limit (hit 2026-12-20 during T-04) | Implementation pauses for hours | Claude implements the task itself with the same tests-first workflow; the task is recorded as Claude-implemented without an independent review (DEC-74) |
| Codex sandbox cannot reach Docker on this machine (seen in T-02) | DB tests not run by the implementer | Claude runs the DB and integration tests on real PostGIS before every PR; CI runs them on a PostGIS service |
