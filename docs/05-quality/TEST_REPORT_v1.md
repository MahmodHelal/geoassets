# Test report v1

Phase 05 · DEC-50, DEC-58, DEC-91 · 2026-12-22 · Prepared by Claude, to be reviewed by the Human Owner

## Result
**The application passes its automated tests, but Phase 05 is not complete.** One acceptance criterion fails (dates in the filters, B-26), and four checks need a person or a device: Safari, a real phone, the first Administrator, and the BO's visual review.

| | Count |
|---|---|
| [Test cases](TEST_CASES_v1.md) | 95: 90 passed, 1 failed, 4 not run |
| Acceptance criteria with a test case | 76 of 76 |
| [Bugs](BUG_REGISTER.md) | 28: 26 closed, 2 open (1 Medium, 1 Low) |
| Open Critical or High | 0 |

## What was run on 2026-12-22
Code: branch `docs/phase05-qa`. The application code is the same as `main` at `3816cdc`; only tests, scripts and documents were added.

| Run | Passed | Failed | Skipped |
|---|---|---|---|
| Unit and API tests (`npm test`): API 234, web 25, shared 29 | 288 | 0 | 0 |
| E2E on Microsoft Edge 159.0.4402.72, desktop and phone size | 189 | 0 | 1 |
| E2E on Google Chrome 159.0.8154.110, desktop and phone size | 189 | 0 | 1 |
| E2E on Mozilla Firefox 160.0.1, desktop size | 88 | 0 | 7 |
| API collection, Postman CLI 1.73.0: 64 requests | 183 checks | 0 | 0 |

- Environment: Windows 11, Node.js 24.19, PostgreSQL with PostGIS in Docker, separate test databases, test accounts, local blank map tiles.
- The one skip on Edge and Chrome is by design: the keyboard test needs the map and the list side by side, which the phone size does not show.
- The collection's schema check was itself tested: with a deliberately wrong schema it failed as it should.
- Performance and backup have their own reports: [performance](perf-2026-12-22.md), [restore drill](restore-drill-2026-12-22.md).

## Browsers
| Browser | Real browser tested? |
|---|---|
| Edge, Chrome | Yes, desktop. The phone size is **emulation**, which is not evidence of a real phone (DEC-58) |
| Firefox | Yes, desktop, with 7 tests not run |
| Safari | **No** |
| Any browser on a real phone | **No** |

**Firefox details.** The test tool drives the installed Firefox through a newer protocol with limits:
- 6 accessibility tests (axe) lose their connection to the page. The page itself does not reload, and one axe check of the assets page run by hand found nothing.
- 1 test of a lost network answer cannot be simulated, so that retry is not proved on Firefox.
- The tool's way of filling fields is not noticed by React, so the tests carry a small workaround for it. Real typing works without it.
- If the user ignores Firefox's location question, the form keeps saying it is locating. Placing the point on the map still works meanwhile.

## Exit criteria
| Criterion | Met? |
|---|---|
| Every approved feature has an executed test case | Yes |
| All high-risk cases pass | Yes for the automated ones; the real phone (TC-88) was not run |
| No open Critical or High bug | Yes |
| All mandatory tests pass (DEC-91) | **No:** TC-71 fails |
| Evidence stored | Yes: this folder, the CI runs and the PRs |

## Remaining risks
- **Real phone:** location, camera and the local HTTPS certificate behave differently on a real device. This is the most important check left.
- **Safari** may differ in date fields, camera and certificate handling.
- **Four fixed bugs have no test for the exact defect** (B-14, B-17, B-18, B-20), so they could come back unnoticed.
- **Same author:** Claude wrote most of the code and its tests. The only independent code review was Codex on T-05, which found 7 defects. A review of asset saving is recommended.

## Decisions needed
1. **B-26:** build a date field that always shows DD/MM/YYYY, or accept the browser's own field in a DEC. Recommendation: build it, because AC-13.4 is approved and a swapped day and month gives wrong results.
2. **Safari:** test on an Apple device, or a BO decision to leave it out of v1.0.
3. **Severities** in the bug register need the Human Owner's review.
