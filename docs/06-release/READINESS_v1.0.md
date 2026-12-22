# Release readiness v1.0: NOT READY

Date: 2026-12-22 · Checked by: Claude (`release-readiness`) · Commit checked: `3816cdc` (`main`)

**The application itself passed every check that was run.** The release is held by missing approvals, missing Phase 05 records and checks only a person can do. No open defect is known, but there is no bug register to prove that (blocker 1).

| Area               | Status    | Evidence                                                                                                                                                                                                                                                  |
| ------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FE build           | ✅        | Fresh clone: `npm ci` 0, `npm run build` 0. Warning: a JavaScript chunk is over 500 kB (page load targets are still met, T-26)                                                                                                                            |
| BE build           | ✅        | Same `npm run build`; `docker compose up --build -d` 0 in 35 s with base images and some layers cached                                                                                                                                                    |
| Clean run          | ✅ partly | Cloned from GitHub into a new folder, `.env.example` copied, started by the README. `/api/health` 200, sample data loaded. ❓ `admin:create` not run: it needs a person at a terminal (DEC-79)                                                            |
| Smoke test         | ✅        | The E2E suite ran against the **delivery image**: desktop 90 passed, phone 89 passed and 1 skipped by design (keyboard test), no server error logged. The dev-only component gallery was left out. Accounts were the E2E test accounts in a test database |
| Tests              | ✅        | CI on `main` at this commit: 288 unit and API tests, 187 E2E passed and 1 skipped, image job with the restore drill. `lint` and `typecheck` 0 in the clone                                                                                                |
| Performance        | ✅        | [perf-2026-12-22.md](../05-quality/perf-2026-12-22.md): every target met with 10,000 assets                                                                                                                                                               |
| Backup and restore | ✅        | [restore-drill-2026-12-22.md](../05-quality/restore-drill-2026-12-22.md)                                                                                                                                                                                  |
| Security basics    | ✅        | `npm audit --omit=dev`: 0 vulnerabilities. Pattern search of tracked files: only local, CI and test passwords, no key or certificate file. Assets API without sign-in: 401. CSP and `nosniff` headers present                                             |
| Open bugs          | ❓        | No GitHub issues and no `B-xx` register. Defects found during implementation are only in PRs and the time log                                                                                                                                             |
| Feature coverage   | ✅        | 15 of 15 features built (matrix below)                                                                                                                                                                                                                    |
| Release notes      | 🟡        | [Draft](RELEASE_NOTES_v1.0.md)                                                                                                                                                                                                                            |
| Delivery package   | ❌        | See blockers 1, 2 and 6                                                                                                                                                                                                                                   |

## Blockers

| #   | Blocker                                                                                                                                                                 | Source         | Who                                                                                                 |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------- |
| 1   | **Phase 05 has no formal outputs:** no test cases `TC-xx`, no bug register `B-xx`, no test report and no feature → test → bug → release traceability                    | DEC-50, DEC-91 | Claude prepares, Human Owner reviews                                                                |
| 2   | **Phase 02 visual approval is not recorded**, and there is no gate report for 02, 04 or 05                                                                              | DEC-61, DEC-89 | BO approves; Claude writes the gates                                                                |
| 3   | **No sign-in from a real phone** over the HTTPS profile                                                                                                                 | T-27, DEC-88   | Human Owner                                                                                         |
| 4   | **First Administrator not created by a person** on a clean run                                                                                                          | T-27, DEC-79   | Human Owner                                                                                         |
| 5   | **Firefox and Safari are not tested.** Tested: Edge locally, Chromium in CI. The "phone" runs are emulation, which DEC-58 does not accept as evidence of a real browser | DEC-58         | Firefox: Claude (needs a browser download). Safari: a person with an Apple device, or a BO decision |
| 6   | **The final report is missing** (experience, time, challenges, results)                                                                                                 | ASSIGNMENT §5  | Claude drafts, Human Owner completes                                                                |

## Not blocking, but should be settled

- **Human Active Time is "not recorded"** for every Phase 04 task (DEC-86). Only the Human Owner can supply it; it must not be invented.
- **Little independent review:** Claude wrote T-04–T-27, and Codex reviewed only T-05 (7 findings, all fixed). One Codex review of the asset write path and the delivery scripts is recommended.
- **Upload finding from T-26:** with 5 uploads at once the worst took about 2× a single one (195 ms). No target applies. Recommendation: accept.
- `THIRD_PARTY_NOTICES.md` covers the skills only. Runtime libraries, the map data shown and the container images are not listed.
- The optional user guide (DEC-60) is not written.

## Corrected during this check

- AC-08.3 (select an asset on the map → details) had no direct test. One was added and passes on desktop and phone.
- AC-10.4 was already asserted, but its test did not name it. It does now.
- `docs/ai-usage-log.md` had no entry for T-17 and T-21–T-25. Added.

## Feature coverage

All 76 acceptance criteria were compared with the tests by ID. Those not cited by ID were traced by reading the tests; AC-08.4 rests on the performance run, and AC-05.2, AC-05.8 and AC-13.4 are asserted in the nearby and components tests.

| Feature                                     | Tasks                  | Tests (file names)                                    | In this release |
| ------------------------------------------- | ---------------------- | ----------------------------------------------------- | --------------- |
| F-01 Sign in and sign out                   | T-05, T-16             | auth.db, shell                                        | yes             |
| F-02 Manage user accounts                   | T-07, T-23             | users.db, users                                       | yes             |
| F-03 Manage categories                      | T-08, T-22             | categories.db, categories                             | yes             |
| F-04 Register an asset                      | T-09, T-11, T-19       | create.db, boundary.db, register, flows               | yes             |
| F-05 Nearby-asset warning                   | T-10, T-11, T-13, T-19 | nearby.db, create.db, update-delete.db, register      | yes             |
| F-06 Edit an asset                          | T-13, T-19             | update-delete.db, register, flows                     | yes             |
| F-07 Delete an asset                        | T-13, T-18             | update-delete.db, details, flows                      | yes             |
| F-08 Asset map                              | T-12, T-17             | read.db, assets; AC-08.4 by the T-26 performance run  | yes             |
| F-09 Asset list                             | T-12, T-17             | read.db, assets; AC-09.2 by the keyboard test in a11y | yes             |
| F-10 Search and filters                     | T-12, T-17             | read.db, assets                                       | yes             |
| F-11 Asset details                          | T-12, T-18             | read.db, details                                      | yes             |
| F-12 Dashboard                              | T-14, T-21             | dashboard.db, dashboard                               | yes             |
| F-13 Language and direction                 | T-15                   | components, shell                                     | yes             |
| F-14 Use the device location (Could)        | T-20                   | location-camera (simulated location)                  | yes             |
| F-15 Take the photo with the camera (Could) | T-20                   | location-camera (simulated camera input)              | yes             |

## Accepted known issues

None. Accepting any item above needs a `DEC-xx`.
