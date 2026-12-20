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

The buffer is a planning assumption, not a measured rate. **Calibration (DEC-86):** after wave 1, the estimates for waves 2–4 are recomputed from wave 1's measured times and the change is recorded here. **Before any parallel run:** check that the tasks share no files, that none needs another's result, and that the TASKS dependency diagram allows it. Parallel waves (TASKS "Order") can shorten calendar time when Codex runs two independent tasks while Claude reviews a third. F-14/F-15 (T-20, Could) are dropped first if time is short.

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
