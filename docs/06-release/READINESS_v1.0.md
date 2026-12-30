# Release readiness v1.0: NOT READY

Date: 2026-12-22 · Checked by: Claude (`release-readiness`) · Commit checked: `3816cdc` (`main`)

**The application passed every automated check.** The release is held by missing approvals and checks only a person can do.

**Updated 2026-12-23:** the Phase 05 records now exist ([test report](../05-quality/TEST_REPORT_v1.md)), Chrome and Firefox were tested, and B-26, B-27 and B-29 to B-69 were found, fixed and retested. The other rows are as first checked.

**Updated 2026-12-28:** the BO replied to the delivery message (DEC-99 to DEC-101): Safari is a known limit, no further full review rounds, and the delivery is a runnable package with Docker Compose. The reply did not mention the visual approval, so blocker 2 stays. On 29 December the Human Owner found B-70 (map background blocked) on the screen; it is fixed and confirmed.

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
| Open bugs | ✅ | [Bug register](../05-quality/BUG_REGISTER.md): 70 recorded, none open |
| Feature coverage   | ✅        | 15 of 15 features built (matrix below)                                                                                                                                                                                                                    |
| Release notes      | 🟡        | [Draft](RELEASE_NOTES_v1.0.md)                                                                                                                                                                                                                            |
| Delivery package | ✅ partly | **2026-12-28:** `scripts/package.sh v1.0` makes `geoassets-v1.0.zip` (about 100 MB, not committed) with [INSTALL](INSTALL.md) in English and Arabic (DEC-101). Tried on Windows from the unpacked folder: image loaded, system healthy, page 200, assets API without sign-in 401, 200 sample assets, backup, full wipe, restore, 200 assets back. Not tried on another computer. Records still open: blockers 2 and 6 |

## Blockers

| #   | Blocker                                                                                                                                                                 | Source         | Who                                                                                                 |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------- |
| 1 | **Phase 05 records wait for review:** [test report](../05-quality/TEST_REPORT_v1.md), test cases and the proposed bug severities | DEC-50, DEC-91 | Human Owner |
| 2 | **Gates 02, 04 and 05 are NO-GO** ([02](../gates/GATE-02-2026-12-22.md), [04](../gates/GATE-04-2026-12-22.md), [05](../gates/GATE-05-2026-12-22.md)): the BO's visual approval and the Human Owner's review of the PRs are not recorded | DEC-61, DEC-89, lifecycle | BO approves the design; Human Owner reviews the PRs |
| 3   | **No sign-in from a real phone** over the HTTPS profile                                                                                                                 | T-27, DEC-88   | Human Owner                                                                                         |
| 4   | **First Administrator not created by a person** on a clean run                                                                                                          | T-27, DEC-79   | Human Owner                                                                                         |
| 6 | **The final report is a [draft](FINAL_REPORT_v1.md):** human time and personal experience are missing | ASSIGNMENT §5 | Human Owner completes |

## Accepted known issues

- **Database password:** `docker-compose.yml` holds a known local password, and the database port is open on the same computer only. Accepted for local delivery only, as an exception to the project spec (DEC-96).
- **Administrator command:** its log lines appear in the terminal only, not in the application log. Accepted for v1.0 (DEC-97).
- **Safari:** not tested, no Apple device available. Known limit of v1.0 by the BO's decision (DEC-99); it was blocker 5.
- **Sign-in limit on Docker Desktop:** devices behind the HTTPS address are counted together (B-39 in the bug register). Accepted for v1.0 (DEC-98).

## Not blocking, but should be settled

- **Human Active Time is "not recorded"** for every Phase 04 task (DEC-86). Only the Human Owner can supply it; it must not be invented.
- **Independent review:** Claude wrote T-04–T-27. Codex has now read all of the application once: T-05 (7 defects), saving and delivery ([13 bugs](../05-quality/CODEX_REVIEW_2026-12-22.md)) and the rest ([27 bugs](../05-quality/CODEX_REVIEW_2026-12-23.md)). All are fixed. The last corrections were tested but not reviewed again.
- **Upload finding from T-26:** with 5 uploads at once the worst took about 2× a single one (195 ms). No target applies. Recommendation: accept.
- **One library has an unusual licence.** `react-leaflet` uses Hippocratic-2.1, which adds conditions on use ([notices](../../THIRD_PARTY_NOTICES.md)). An organization that wants to use the application should let its legal contact read them first, or have the library replaced.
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
