# Test report v1

Phase 05 · DEC-50, DEC-58, DEC-91 · 2026-12-22 · Prepared by Claude, to be reviewed by the Human Owner

## Result
**The application passes all its automated tests, but Phase 05 is not complete.** Four checks need a person or a device: Safari, a real phone, the first Administrator, and the BO's visual review. Sixteen bugs were found in this phase: three in our own tests (B-26, B-27, B-29) and thirteen in an [independent review by Codex](CODEX_REVIEW_2026-12-22.md) (B-30 to B-42). All were fixed and retested the same day.

| | Count |
|---|---|
| [Test cases](TEST_CASES_v1.md) | 95: 91 passed, 0 failed, 4 not run |
| Acceptance criteria with a test case | 76 of 76 |
| [Bugs](BUG_REGISTER.md) | 42, all closed |
| Open bugs | 0 |

## What was run on 2026-12-22
Code: branch `fix/codex-review-findings`: `main` at `be7f378` plus the fixes for B-30 to B-42. All runs below are after the fixes.

| Run | Passed | Failed | Skipped |
|---|---|---|---|
| Unit and API tests (`npm test`): API 242, web 29, shared 29 | 300 | 0 | 0 |
| E2E on Microsoft Edge 159.0.4402.72, desktop and phone size | 205 | 0 | 1 |
| E2E on Google Chrome 159.0.8154.110, desktop and phone size | 205 | 0 | 1 |
| E2E on Mozilla Firefox 160.0.1, desktop size | 95 | 0 | 8 |
| API collection, Postman CLI 1.73.0: 64 requests | 183 checks | 0 | 0 |
| Backup and restore drill for failures, Bash and PowerShell | 5 checks each | 0 | 0 |

- Environment: Windows 11, Node.js 24.19, PostgreSQL with PostGIS in Docker, separate test databases, test accounts, local blank map tiles.
- The first Edge run had 1 failure: Windows could not open a network connection for a test sign-in (`ENOBUFS`), before the application was reached. The whole Edge suite was run again and passed; the table shows that second run.
- The one skip on Edge and Chrome is by design: the keyboard test needs the map and the list side by side, which the phone size does not show.
- The collection's schema check was itself tested: with a deliberately wrong schema it failed as it should.
- Performance and backup have their own reports: [performance](perf-2026-12-22.md), [restore drill](restore-drill-2026-12-22.md).

## Browsers
| Browser | Real browser tested? |
|---|---|
| Edge, Chrome | Yes, desktop. The phone size is **emulation**, which is not evidence of a real phone (DEC-58) |
| Firefox | Yes, desktop, with 8 tests not run |
| Safari | **No** |
| Any browser on a real phone | **No** |

**Firefox details.** The test tool drives the installed Firefox through a newer protocol with limits:
- 6 accessibility tests (axe) lose their connection to the page. The page itself does not reload, and one axe check of the assets page run by hand found nothing.
- 2 tests of a lost network answer cannot be simulated, so that retry is not proved on Firefox.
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
- **Timing:** B-29 passed several full runs before one CI run caught it. Other faults that depend on timing may still exist.
- **Real phone:** location, camera and the local HTTPS certificate behave differently on a real device. This is the most important check left.
- **Safari** may differ in the calendar, camera and certificate handling.
- **Four fixed bugs have no test for the exact defect** (B-14, B-17, B-18, B-20), so they could come back unnoticed.
- **Same author:** Claude wrote most of the code and its tests. Codex reviewed sign-in (T-05: 7 defects) and asset saving and delivery (T-11, T-13, T-27: 13 bugs). Both reviews found real faults, so the parts nobody else has read probably hold more. The fixes for B-30 to B-42 were not reviewed independently.

## Decisions needed
1. **Safari:** test on an Apple device, or a BO decision to leave it out of v1.0.
2. **Severities** in the bug register need the Human Owner's review.
