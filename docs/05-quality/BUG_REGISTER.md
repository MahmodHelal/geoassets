# Bug register v1

Phase 05 · DEC-50, DEC-91 · 2026-12-22 · Prepared by Claude.

**Read this first**
- B-01 to B-25 and B-28 were **found and fixed during Phase 04** (B-26, B-27 and B-29 were found and fixed in Phase 05). They are recorded here afterwards, from the PRs, the T-05 review and the time log. They were not logged as bugs when found.
- Severities follow [test-engineering.md](../../methodology/references/test-engineering.md) §5. Except for B-04 to B-10 (set by the Codex review), they are **Claude's proposal and need the Human Owner's review**.
- No GitHub issue was created for any of them.
- "Retest" names what proves the fix. All named tests passed in the run of 2026-12-22 ([test report](TEST_REPORT_v1.md)). Where no test guards the exact defect, it says so.
- Mistakes in the tests or in measuring scripts are not listed: they were never product defects.

## Summary
| Severity | Open | Closed | Total |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 0 | 7 | 7 |
| Medium | 0 | 14 | 14 |
| Low | 0 | 8 | 8 |
| **Total** | 0 | 29 | 29 |

## Open
None.

## Closed
| ID | Severity | Feature | Bug | Found by | Fix | Retest |
|---|---|---|---|---|---|---|
| B-01 | High | F-04 | Valid points in the waters between the coast and the 12-mile zone's baseline were treated as outside the Kingdom | Boundary test, T-09 | Internal waters added (DEC-95), PR #9 | `boundary`: "internal waters" ×2 |
| B-02 | Medium | F-05 | At exactly 10 m the warning could be missed: the index check and the distance disagreed by less than a nanometre in 3 of 5 regions | GIS test, T-10 | Decided on the reported distance, PR #10 | `nearby`: 10 m in five regions |
| B-03 | Medium | F-04 | A retry racing the first save could be answered with a nearby warning about its own asset | Parallel test, T-11 | The key is read again before the warning, PR #11 | `create`: "same key in parallel" |
| B-04 | High | F-01 | A sign-in racing a password reset could keep a session with the old password | Codex review #1 | PR #14 | `auth`: review #1 |
| B-05 | High | F-01 | Parallel wrong passwords could all pass the attempt limit | Codex review #2 | PR #14 | `auth`: review #2 |
| B-06 | Medium | F-01 | The block could end earlier than 15 minutes after the 5th failure | Codex review #3 | PR #14 | `auth`: review #3 |
| B-07 | Medium | F-02 | Resetting the own password was possible with the id in upper case | Codex review #4 | PR #14 | `users`: review #4 |
| B-08 | Medium | F-01 | The cookie lost `Secure` for hosts that only start with "localhost" | Codex review #5 | PR #14 | `auth`: review #5 |
| B-09 | Low | F-02 | Role change, activation and deactivation had no security events of their own | Codex review #6 | PR #14 | `users`: review #6 |
| B-10 | Low | F-01 | A refused sign-in of an inactive account was not counted | Codex review #7 | PR #14 | `auth`: review #7 |
| B-11 | Medium | F-08, F-09 | An asset selected in the list was not visible on the map when its marker was inside a cluster | E2E, T-17 | The cluster is opened, PR #18 | `assets` (E2E): "selecting a list row" |
| B-12 | Low | F-09 | On the phone the result count was not always visible | E2E, T-17 | PR #18 | `assets` (E2E): result count, phone |
| B-13 | Low | F-11 | An unexpected error showed the generic message without its code | E2E, T-18 | PR #19 | `api` (unit): "unknown code" |
| B-14 | Medium | F-11 | On the phone the map controls covered the details sheet | E2E, T-18 | PR #19 | `details` (E2E), phone; no test checks the overlap itself |
| B-15 | High | F-04 | On the phone, with no matching assets, the "no match" message blocked taps, so a point could not be placed | E2E, T-19 | Hidden while the form is open, PR #20 | `location-camera` (E2E): opens on a no-match search |
| B-16 | Medium | F-04 | On the phone the form covered the pin | E2E, T-19 | Map above the form, PR #20 | `register` (E2E), phone; screenshots |
| B-17 | Medium | F-08 | Leaving the map during a zoom raised a page error | E2E, T-21 | PR #22 | No dedicated test |
| B-18 | Medium | F-01 | Right after sign-out the page raised an error reading the cleared user | E2E, T-21 | PR #22 | `shell` (E2E): sign-out; no test checks for page errors |
| B-19 | Low | F-03 | The conflict notice on Categories spoke of "this asset" | Screenshot review, T-22 | Own text, PR #23 | `categories` (E2E): "concurrent rename" |
| B-20 | Low | F-03, F-13 | Category names were aligned by their own language instead of the page | Screenshot review, T-22 | PR #23 | Screenshots T-22 only |
| B-21 | Medium | F-13 | The language button's accessible name did not contain its visible text (WCAG 2.5.3) | axe, T-25 | PR #26 | `a11y` (E2E) |
| B-22 | Low | F-08 | Map attribution links could be told apart by color only (WCAG 1.4.1) | axe, T-25 | PR #26 | `a11y` (E2E) |
| B-23 | Medium | F-12 | The scrolling content could not be reached by keyboard (WCAG 2.1.1) | axe, T-25 | PR #26 | `a11y` (E2E) |
| B-24 | High | NFR-04 | The HTTPS profile failed when opened by IP address, which is how a phone opens it | Drill, T-27 | `default_sni`, PR #28 | Checked on the LAN IP ([drill](restore-drill-2026-12-22.md)); real phone not run |
| B-25 | High | NFR-13 | Restore dropped the database before it refused a system that was not empty | CI drill, T-27 | Check moved first, PR #28 | CI job `image`: refusal keeps the 1,000 assets |
| B-28 | High | NFR-13 | Backup failed on Linux: the container could not write to the backup folder | CI drill, T-27 | PR #28 | CI job `image`: drill on Ubuntu |
| B-26 | Medium | F-10, F-13 · TC-71 | The two date fields in the filters showed the browser's own format (`mm/dd/yyyy` on the tested PC) instead of DD/MM/YYYY, so 03/04 could be read as the wrong day | Screenshot review, Phase 05 | Own date field, always DD/MM/YYYY; the browser's calendar still opens from its button, PR #31 | `format` (unit) and `assets` (E2E): "B-26". [Before](evidence/B-26-B-27-before.png), [after](evidence/B-26-B-27-after-ar-desktop.png), [after, phone size](evidence/B-26-B-27-after-ar-phone.png) |
| B-27 | Low | F-10, F-13 | The Arabic result count ignored Arabic plural rules: "4 أصل" instead of "4 أصول" | Screenshot review, Phase 05 | Right form for each number, PR #31 | `plurals` (unit): "B-27"; `assets` (E2E). Same screenshots |
| B-29 | Medium | F-08, F-10 | When a second result arrived during the map's zoom (about a quarter of a second), the map stayed on the old view. On a phone it could be empty although one asset matched. The device location had the same weakness. Changing any filter again corrected it | A random E2E failure in CI on PR #32, a documents-only change | The move waits for the end of the zoom, PR #33 | `assets` (E2E): "B-29", failed before the fix at both sizes and passed 10 of 10 after. [Before, from CI](evidence/B-29-before-ci-phone.jpg). For the device location no test checks this timing |

Closed means fixed with the retest shown; the regression check is the full suite of 2026-12-22. B-14, B-17, B-18 and B-20 have no test for the exact defect, so a repeat could go unnoticed.

## Notes (not bugs)
- **The OpenAPI document is incomplete:** it lists the success answers only, not the error codes, and not the form body of asset create and edit. It cannot be noticed from the screens, so it is not filed as a bug. It matters only if another system will use the API.
- **Five photo uploads at once** took up to 195 ms, about twice a single one. No target applies ([performance report](perf-2026-12-22.md)). Recommendation: accept.
