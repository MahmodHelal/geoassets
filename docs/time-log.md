# Time Log

| Date | Phase | Activity | Approx. duration |
|---|---|---|---|
| 2026-12-14 | 00 | Codex source verification and local AGY transcription-role documentation update (DEC-07) | Not measured |
| 2026-12-08 | 00 | Kick-off meeting | 2:46 h |
| 2026-12-09 → 12-11 | 00 | Receiving guidance (voice notes) and understanding the assignment | — |
| 2026-12-14 | 00 | Local transcription of recordings, master prompt review, skills research and comparison, installation, repo creation | — |
| 2026-12-14 | 01 | Comparing the assignment with the requirements, verifying competitor research, preparing the BO questions (41 questions + 7 proposals) | — |
| 2026-12-14 | 00 | Building the 3 custom skills + evals (2 iterations) | — |
| 2026-12-14 | 00 | Converting the repository to English and reviewing it | — |
| 2026-12-14 | 00 | Constitution, skill register and corrections after an external review | — |
| 2026-12-14 | 00 | GIS, QA and API reference checklists | — |
| 2026-12-14 | 00 | CI/CD and deployment reference checklist | — |
| 2026-12-14 | 01 | Gap analysis with the consultant skill; 10 questions added | — |
| 2026-12-14 | 00 | Orchestration protocol; first delegated runs (Codex review, AGY research) | — |
| 2026-12-14 | 01 | BO package closeout: Codex review, AGY research check, questionnaire v1.1, comparison, traceability, notices | Not measured |
| 2026-12-14 | 00 | AGY transcript review (DEC-07) and guidance update G13–G18 | Not measured |
| 2026-12-14 | 01 | Questionnaire v1.2 (pros and cons, Q-39, Q-52) | Not measured |
| 2026-12-14 | 01 | Final closeout v1.3 and Codex re-review | Not measured |
| 2026-12-14 | 01 | Final pre-share review (Codex + AGY) and v1.4 wording fixes | Not measured |
| 2026-12-14 | 00–01 | Milestone audit after submission: tracker, evaluations, security record, measurement | See "Measured values" below; Claude session time measured as a whole, not per activity |
| 2026-12-14 | 00 | QA skills research review (GeoAssets part), in parallel with Business Analysis | Codex 39 s + 264 s, AGY 341 s (measured, relay); Claude session time not measured separately |
| 2026-12-14 | 01 | BO answers recorded as decisions; Business Analysis v1.0 (EN + AR); status corrections | Codex review measured; Claude and human time not separated for this task (see the BA measured values) |
| 2026-12-15 | 01 | BO approval recorded (DEC-70–DEC-74), BA updated, gate 01 re-run (GO) | Claude only, no delegated runs; time and tokens not separated per task |
| 2026-12-15 | 02 | Design Spec v1 + interactive prototype, browser check, one Codex read-only review and fixes | Claude + 1 Codex review run; time and tokens not separated per task |
| 2026-12-15 | 03 | Engineering Planning draft v1 (project spec, 12 ADRs, feature design, 27 tasks, plan, approval pack EN + AR), one Codex read-only review and fixes | Claude + 1 Codex review run; time and tokens not separated per task |
| 2026-12-16 | 03 | BO approval recorded (DEC-75–DEC-93), answers applied to specs, BA follow-ups, gate 03 | Claude; not measured separately |

## Measurement method (from 2026-12-14 onward)

Three kinds of value are kept apart: **Measured** (from a machine record), **Estimated** (stated by the Human Owner, labelled as such), **Not available**. No duration or token count is filled in from memory.

| What | Source | Status |
|---|---|---|
| Human working time | Human Owner's own record | Not available for 12-08 → 12-14 except the 2:46 h meeting; to be logged per session from now on |
| Claude session activity | Local session log (timestamps, token usage) | Measured for the main 12-14 session (below); other sessions not recovered |
| Codex / AGY run time | Relay `result.json` start and finish times | Measured per run (below) |
| Codex tokens | Relay `events.jsonl` usage | Measured (input includes cached input) |
| AGY tokens | — | Not reported by the relay |
| Parallel execution | Overlapping run start/finish times | Measured where runs overlapped (below) |
| Review and correction | Count of review findings accepted and fixed | Measured (SUBMISSION_READINESS review records) |
| Waiting time (BO answers) | Submission date → answer dates in `BO_RESPONSES.md` | Starts at submission |
| Money cost | Subscription plans; no per-run billing record | Not available |
| Rework from incorrect AI output | Findings accepted per review round | Measured (below) |

### Measured values recovered on 2026-12-14

| Item | Value | Source |
|---|---|---|
| Main Claude session, 12-14 | 7.3 h span; 3.6 h active (gaps under 15 min counted); 80 user messages; ~1.27 M output tokens; ~264 M cache-read tokens | Local session log (content not published) |
| Codex read-only reviews | 174 s (v1 questionnaire), 186 s (v1.3), 222 s (whole repo) | Relay results |
| AGY read-only runs | 421 s (research re-check), 234 s (transcript review), 141 s (Arabic copy review) | Relay results |
| Parallel runs | Codex whole-repo review and AGY Arabic review ran at the same time (222 s and 141 s, overlapping) | Relay results |
| Local meeting transcription | 9,991 s of audio took 28,595 s (7.9 h) on CPU; ran unattended in parallel with other work | Transcription log (private) |
| AGY transcript-tail review | 139 s | Relay result |
| Cross-agent skill evaluation | Claude ~24 s, Codex ~31 s, AGY ~91 s per run; 2 runs each | `methodology/evaluations/cross-agent-2026-12-14.md` |
| Rework found by independent review | v1 questionnaire: NOT READY (Codex) → v1.1; v1.3: 6 findings; whole repo: 5 findings; Arabic copy: 15 notes; all accepted | SUBMISSION_READINESS review records |

### Measured values, Business Analysis v1.0 and status corrections (2026-12-14)

| Item | Value | Kind | Source |
|---|---|---|---|
| Codex read-only review of BA v1.0 | 95 s (19:56:49–19:58:24 UTC); 535,629 input tokens (415,360 cached), 2,775 output tokens (566 reasoning) | Measured | Relay `result.json` and `events.jsonl` |
| Review findings → rework | 1 Major + 3 Minor, all fixed in one round in both language copies; no second review (DEC-69) | Measured (count) | ai-usage-log 2026-12-14 |
| Human Owner review → rework | Stale gate report, BA "Submitted" before any sending was recorded, DEC-48/DEC-69 not applied everywhere: fixed in one round (A-26) | Measured (count) | CLOSEOUT_REGISTER A-26 |
| Claude time and tokens for BA v1.0 | Not separated from the rest of the 12-14 session; the session log does not mark where this task starts | Unavailable per task | — |
| Human time | Not recorded for this task | Unavailable | — |
| Money cost | Not available: runs use subscriptions, with no per-run billing | Unavailable | — |

**Claims this does not support:** time saved compared with working without AI. There is no measured baseline for the same work done without AI, so no saving is claimed. What the records do show is where AI output needed correction (the review rows above) and how long the independent reviews took.

## From Phase 04 (DEC-86)

Each task is logged with separate times: Human Active Time, AI Execution Time, AI Review Time, Machine Time, and Total (elapsed), plus tokens/cost where reported and rework loops.

| Date | Task | Human Active | AI Execution | AI Review | Machine | Total | Tokens / cost | Rework loops |
|---|---|---|---|---|---|---|---|---|
| 2026-12-20 | T-01 scaffold | not recorded | 9 min 31 s (Codex) | ≈ 4 min (Claude: diff, SHAs, gates; added react-leaflet missed in the brief) | 80 s local gates + CI | ≈ 25 min (brief 16:05 → merge #1) | Codex 2.65 M input (2.60 M cached), 9.6 k output | 0 (1 reviewer fix) |
| 2026-12-20 | T-03 shared | not recorded | 8 min 33 s (Codex) | ≈ 3 min | 15 s local gates + CI | ≈ 14 min (dispatch 16:20 → merge #2) | Codex 1.75 M input (1.69 M cached), 12.3 k output | 0 |
| 2026-12-20 | T-02 db | not recorded | 9 min 11 s (Codex) | ≈ 6 min (Claude ran PostGIS tests; Docker unreachable from the Codex sandbox; compared migration with §4) | 23 s gates + image pull + DB tests + CI | ≈ 16 min (dispatch 16:20 → merge #3 16:36) | Codex 2.63 M input (2.58 M cached), 12.6 k output | 0 |
| 2026-12-20 | T-04 api platform | not recorded | ≈ 12 min (Claude; Codex usage limit, 2 failed dispatches ≈ 1 min) | included | gates + DB tests + smoke run + CI | ≈ 25 min (16:49 → merge #4) | Claude tokens not reported per task | 2 (type fixes, import extensions) |
| 2026-12-20 | T-05 auth + admin CLI | not recorded | ≈ 8 min (Claude; tests first, from commit times 19:06 → 19:14) | included | gates + DB tests + CLI non-TTY check + CI | ≈ 35 min incl. wait for the Human Owner (19:06 → merge #5 19:41) | Claude tokens not reported per task | 3 (strip-only syntax, hook order, non-TTY hang) |
| 2026-12-20 | T-06 authz matrix | not recorded | ≈ 2 min (Claude) | included | gates + CI | ≈ 6 min (19:41 → merge #6 19:47) | not reported | 1 (business 401 vs access 401) |
| 2026-12-20 | T-07 users API | not recorded | ≈ 5 min (Claude) | included | gates + race test ×5 + CI | ≈ 7 min (19:47 → merge #7 19:54) | not reported | 1 (parameter property refused by Node; erasableSyntaxOnly added) |
| 2026-12-20 | T-08 categories API | not recorded | ≈ 3 min (Claude) | included | gates + CI | ≈ 5 min (19:52 → merge #8 19:57) | not reported | 0 |
| 2026-12-20 | T-09 boundary | not recorded (licence reading and 2 decisions in chat) | ≈ 15 min (Claude; downloads ≈ 6 min, slow server) | included | gates + DB tests + layer checks in PostGIS | ≈ 25 min to PR (19:44 →) | not reported | 1 (coastal gap found by the test → internal waters added, DEC-95) |
| 2026-12-20 | T-10 nearby + GIS oracle | not recorded | ≈ 3 min (Claude) | included | gates + 3 repeat runs + CI | ≈ 9 min (20:21 → merge #10 20:30) | not reported | 1 (ST_DWithin vs ST_Distance at exactly 10 m) |
| 2026-12-20 | T-11 create asset | not recorded | ≈ 6 min (Claude) | included | gates + parallel test ×5 + CI | ≈ 10 min (20:26 → merge #11 20:36) | not reported | 3 (retry race vs nearby, contract code order, lint) |
| 2026-12-20 | T-12 read assets | not recorded | ≈ 2 min (Claude) | included | gates + CI | ≈ 5 min to PR (20:36 →) | not reported | 1 (bigint type in a test) |
| 2026-12-21 | T-13 update/delete asset | not recorded | ≈ 3 min (Claude) | included | gates + CI | ≈ 12 min incl. Docker restart (10:05 → merge #13) | not reported | 0 |
| 2026-12-21 | T-05 review fixes (Codex findings) | not recorded | ≈ 6 min (Claude) | included | gates + race tests ×5 + CI | ≈ 10 min (→ merge #14) | not reported | 7 (all review findings) |
| 2026-12-21 | T-14 dashboard API | not recorded | ≈ 1 min (Claude) | included | gates + CI | ≈ 4 min (→ merge #15) | not reported | 0 |
| 2026-12-21 | T-15 web foundation + F-13 | not recorded | ≈ 10 min (Claude) | included | gates + E2E 8 on Edge + screenshot review | ≈ 20 min (10:20 → merge #16) | not reported | 2 (test regex, toast locator) |
| 2026-12-21 | T-16 sign-in + shell | not recorded | ≈ 6 min (Claude) | included | gates + E2E 30 on Edge (desktop + phone) + screenshot review | ≈ 15 min to PR | not reported | 2 (shared dist for API start, sign-out icon direction) |
| 2026-12-21 | T-17 map, list, search, filters | not recorded | ≈ 15 min (Claude) | included | gates + E2E 52 on Edge (desktop + phone) + screenshot review | ≈ 40 min to PR | not reported | 4 (cluster types, selected marker inside a cluster, phone grid rows, phone result count) |
| 2026-12-21 | T-18 details + delete | not recorded | ≈ 8 min (Claude) | included | gates + E2E 62 on Edge + screenshot review | ≈ 25 min to PR | not reported | 4 (detail response shape, generic error text, panel grid placement, sheet under map controls) |
| 2026-12-21 | T-19 register + edit, nearby warning, save states | not recorded | ≈ 30 min (Claude) | included | gates + E2E 84 on Edge (desktop + phone) + screenshot review | ≈ 30 min to PR (12:52 →) | not reported | 5 (status label and nearby twin in the new tests; lint: state set in effects; phone: the no-match overlay blocked map taps; phone: the sheet hid the pin → map above the form) |
| 2026-12-21 | T-20 device location and camera (Could) | not recorded | ≈ 15 min (Claude) | included | gates + E2E 96 on Edge (desktop + phone) + screenshot review | ≈ 20 min to PR | not reported | 0 |
| 2026-12-21 | T-21 dashboard | not recorded | ≈ 10 min (Claude) | included | gates + E2E 104 on Edge (desktop + phone) + screenshot review | ≈ 35 min to PR (Docker restart included) | not reported | 2 (Leaflet zoom-end after the map is removed; shell read the user after sign-out cleared it) |
| 2026-12-21 | T-22 categories | not recorded | ≈ 12 min (Claude) | included | gates + E2E 124 on Edge (desktop + phone) + screenshot review | ≈ 35 min to PR | not reported | 2 (conflict retry expectation in the test; name cells aligned by the name's language instead of the page) |
| 2026-12-22 | T-23 users | not recorded | ≈ 12 min (Claude) | included | gates + E2E 144 on Edge (desktop + phone) + screenshot review | ≈ 30 min to PR | not reported | 0 |
| 2026-12-22 | T-24 synthetic data generator | not recorded | ≈ 15 min (Claude) | included | gates + 10,000-asset load timed (2.9 s) | ≈ 30 min to PR | not reported | 1 (geography boundary check ~25 ms a point: moved to indexed subdivided parts with a 1 km margin) |
| 2026-12-22 | T-25 E2E flows, axe, keyboard, CI | not recorded | ≈ 20 min (Claude) | included | gates + E2E 185 on Edge (desktop + phone) | ≈ 45 min to PR | not reported | 3 a11y fixes found by axe (language button name, attribution link, scrollable main) |
| 2026-12-22 | T-26 performance test | not recorded | ≈ 20 min (Claude) | included | gates + full `npm run perf` (10,000 assets): every target met | ≈ 40 min to PR | not reported | 2 script fixes (search response matched by parsed query; photo noise generator) |
| 2026-12-22 | T-27 delivery: image, compose, backup/restore, run instructions | not recorded | ≈ 35 min (Claude) | included | gates + image build + restore drill (bash and PowerShell) + HTTPS profile on the LAN IP | ≈ 60 min to PR | not reported | 4 drill fixes (photos.mjs missing from image; shared build skipped in image; PowerShell 5.1 stderr; Caddy default_sni for IP access) |
| 2026-12-22 | Phase 05 documentation, Chrome and Firefox runs, API collection | not recorded | not measured (Claude) | included | gates + E2E on Edge, Chrome and Firefox + 64-request Postman CLI run | not measured | not reported | 2 (Firefox test-tool workaround; Postman CLI path) |
| 2026-12-22 | B-26, B-27 fixes | not recorded | not measured (Claude) | included | gates + full E2E on Edge, Chrome and Firefox + screenshot review | not measured | not reported | 1 (error message wording and its full stop in Arabic) |
| 2026-12-22 | Gates 02, 04, 05 and draft final report | not recorded | not measured (Claude) | included | link and number check | not measured | not reported | 0 |
| 2026-12-22 | B-29 fix | not recorded | not measured (Claude) | included | gates + full E2E on Edge, Chrome and Firefox | not measured | not reported | 1 (the first reproduction test did not show the fault) |
| 2026-12-22 | Codex review of T-11, T-13, T-27 | not recorded | 418 s and 369 s in parallel (Codex) | not measured (Claude) | screen and script reproduction | not measured | 2.69 M and 1.66 M input tokens | 1 (failed start) |
| 2026-12-22 | B-30 to B-42 fixes | not recorded | not measured (Claude) | included | gates + full E2E on Edge, Chrome and Firefox + API collection + drill (Bash, PowerShell) | not measured | not reported | 1 (a check script that did not end) |
| 2026-12-23 | Second Codex review, B-43 to B-69 fixes | not recorded | not measured (Claude) | included | gates + full E2E on Edge, Chrome and Firefox + API collection + drill (Bash, PowerShell) | not measured | not reported | 2 (12 cases from the review of the fixes; a name clash that broke one test run) |
