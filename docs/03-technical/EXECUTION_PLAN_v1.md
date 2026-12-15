# GeoAssets — AI-Led Execution Plan v1

> **Status:** Draft v1, 2026-12-15, for the BO's approval with Engineering Planning (DEC-47, DEC-48, DEC-74). Values below are **estimates** unless marked measured; actuals are recorded during Phase 04 in `docs/time-log.md` and `docs/ai-usage-log.md`.

## 1. Who does what

| Role | Work | Rule |
|---|---|---|
| Claude (orchestrator) | Briefs each task from [TASKS_v1.md](TASKS_v1.md), dispatches it, reviews the diff against the task, re-runs the tests, writes small tasks itself (T-06, T-14), integrates and commits | Only integrator (AGENTS.md §5) |
| Codex (implementer) | Implements tasks T-01–T-27 on a task branch through `codex-delegate`; writes tests first | Never commits or pushes; read-only reviews in phases 01–03 |
| Antigravity | Phase 05 browser testing on real browsers; optional second pair of eyes on UI tasks only when a UI defect pattern repeats | Only where it adds value (DEC-74) |
| Human Owner | Approves the plan, reviews each PR (diff summary, tests, screenshots), approves every push and merge, downloads the boundary file (T-09) | Per-action approval (AGENTS.md rule 7) |

## 2. Workflow per task

1. Claude writes the brief: task text + linked spec sections + the exact test commands (no other context needed).
2. Codex runs: tests first (failing), code, tests green, report with commands and output.
3. Claude review: scope vs task, rules vs BA, re-run `npm run lint && npm run typecheck && npm test` (+ E2E for UI), check the authorization matrix, UI screenshots in AR/EN × phone/desktop.
4. Rework (same Codex session) only for real findings; each loop is counted.
5. Human Owner approves → commit, push, PR, CI green → merge.

## 3. Schedule (estimate)

| Wave | Tasks | AI time | Human time | Calendar (with reviews and waiting) |
|---|---|---|---|---|
| 1 Foundation | T-01–T-04 | 2 h 30 min | 1 h 40 min | Day 1 |
| 2 Server | T-05–T-14 | 6 h 45 min | 4 h 35 min | Days 1–2 |
| 3 Web | T-15–T-23 | 6 h 40 min | 4 h 00 min | Days 2–3 |
| 4 Quality and delivery | T-24–T-27 | 2 h 50 min | 1 h 50 min | Day 4 |
| Rework buffer (+30 %) | — | 5 h 40 min | 3 h 40 min | spread |
| **Total** | 27 tasks | **≈ 24 h 25 min** | **≈ 15 h 45 min** | **≈ 4 working days** |

The buffer is a planning assumption, not a measured rate. Parallel waves (TASKS "Order") can shorten calendar time when Codex runs two independent tasks while Claude reviews a third. F-14/F-15 (T-20, Could) are dropped first if time is short.

## 4. What is measured per task

| Measure | Source | Kind |
|---|---|---|
| AI run time | relay `result.json` duration | Measured |
| Human review time | Human Owner's own record | Measured or estimated (marked) |
| Tests added / passing | test runner output | Measured |
| Review findings (by severity) and rework loops | PR review notes | Measured |
| Defects found later that trace to the task (`B-xx`) | Phase 05 | Measured |
| Tokens / cost | Not available per run (subscriptions) | Unavailable — stated, not invented |

## 5. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| Boundary licence unsuitable | T-09 blocked | Natural Earth fallback for development only, flagged; ask the BO |
| 10,000 markers slow on phones | NFR-01 missed | Measured in T-26; canvas markers fallback (ADR-007) |
| Exactly-10 m floating-point edge | Flaky test | Reported as a finding, no hidden tolerance (ADR-005) |
| Safari / iPhone specifics (HEIC, geolocation over HTTP) | F-14/F-15 gaps | Documented limits; tested on a real device in Phase 05 |
| AI invents behaviour not in the spec | Scope creep | Tasks forbid it; Claude review checks against BA; matrix and AC-named tests |
| Docker not available on a reviewer's machine | Cannot run | Native-run instructions as a fallback (Node 24 + PostGIS) |
