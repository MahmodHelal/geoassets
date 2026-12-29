# Test report v1

Phase 05 · DEC-50, DEC-58, DEC-91 · 2026-12-23 · Prepared by Claude, to be reviewed by the Human Owner

## Result
**The application passes all its automated tests, but Phase 05 is not complete.** Three checks need a person: a real phone, the first Administrator, and the BO's visual review. Safari was not tested and is a known limit (DEC-99). 44 bugs were found in this phase: one on the screen by the Human Owner on 29 December (B-70), three in our own tests (B-26, B-27, B-29) and forty in two independent reviews by Codex, on [22 December](CODEX_REVIEW_2026-12-22.md) (B-30 to B-42) and [23 December](CODEX_REVIEW_2026-12-23.md) (B-43 to B-69). All were fixed and retested.

| | Count |
|---|---|
| [Test cases](TEST_CASES_v1.md) | 95: 91 passed, 0 failed, 4 not run |
| Acceptance criteria with a test case | 76 of 76 |
| [Bugs](BUG_REGISTER.md) | 70, all closed |
| Open bugs | 0 |

## What was run on 2026-12-23
Code: branch `fix/second-review-and-notices`: `main` at `b50fd59` plus the fixes for B-43 to B-69. All runs below are after the fixes.

| Run | Passed | Failed | Skipped |
|---|---|---|---|
| Unit and API tests (`npm test`): API 247, web 33, shared 29 | 309 | 0 | 0 |
| E2E on Microsoft Edge 159.0.4402.72, desktop and phone size | 266 | 0 | 4 |
| E2E on Google Chrome 159.0.8154.110, desktop and phone size | 266 | 0 | 4 |
| E2E on Mozilla Firefox 160.0.1, desktop size | 119 | 0 | 16 |
| API collection, Postman CLI 1.73.0: 64 requests | 183 checks | 0 | 0 |
| Backup and restore drill for failures, Bash and PowerShell | 10 and 7 checks | 0 | 0 |

- Environment: Windows 11, Node.js 24.19, PostgreSQL with PostGIS in Docker, separate test databases, test accounts, local blank map tiles.
- The 4 skips on Edge and Chrome are by design: tests that only make sense on one of the two sizes, for example the phone map that is hidden behind the list.
- The collection's schema check was itself tested: with a deliberately wrong schema it failed as it should.
- Performance and backup have their own reports: [performance](perf-2026-12-22.md), [restore drill](restore-drill-2026-12-22.md).

## Browsers
| Browser | Real browser tested? |
|---|---|
| Edge, Chrome | Yes, desktop. The phone size is **emulation**, which is not evidence of a real phone (DEC-58) |
| Firefox | Yes, desktop, with 16 tests not run |
| Safari | **No** |
| Any browser on a real phone | **No** |

**Firefox details.** The test tool drives the installed Firefox through a newer protocol with limits:
- 6 accessibility tests (axe) lose their connection to the page. The page itself does not reload, and one axe check of the assets page run by hand found nothing.
- The tests of a lost or delayed network answer cannot be simulated, so those retries are not proved on Firefox. Two more are for the phone size only.
- The tool's way of filling fields is not noticed by React, so the tests carry a small workaround for it. Real typing works without it.
- If the user ignores Firefox's location question, the form keeps saying it is locating. Placing the point on the map still works meanwhile.

## Exit criteria
| Criterion | Met? |
|---|---|
| Every approved feature has an executed test case | Yes |
| All high-risk cases pass | Yes for the automated ones; the real phone (TC-88) was not run |
| No open Critical or High bug | Yes |
| All mandatory tests pass (DEC-91) | Yes for the automated ones; four checks were not run |
| Evidence stored | Yes: this folder, the CI runs and the PRs |

## Remaining risks
- **Map background:** the automated tests use blank local tiles, so they cannot notice a fault with the real map server (B-70). Look at the real map after each delivery.
- **Timing:** B-29 passed several full runs before one CI run caught it. Other faults that depend on timing may still exist.
- **Real phone:** location, camera and the local HTTPS certificate behave differently on a real device. This is the most important check left.
- **Safari** may differ in the calendar, camera and certificate handling.
- **Four fixed bugs have no test for the exact defect** (B-14, B-17, B-18, B-20), so they could come back unnoticed.
- **Same author:** Claude wrote most of the code and its tests. Codex has now read all of the application once and found real faults every time (47 bugs in three reviews). A review of the latest fixes found more cases, which were changed; those last changes were not reviewed again. More faults are likely in rare sequences of events, less so in normal use.

## Decisions needed
1. **Safari:** decided on 2026-12-28. It is a known limit of v1.0 unless an Apple device becomes available (DEC-99).
2. **Severities** in the bug register need the Human Owner's review.
