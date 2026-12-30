# Test cases v1

Phase 05 · DEC-50, DEC-91 · 2026-12-23 · Results: [test report](TEST_REPORT_v1.md) · Bugs: [bug register](BUG_REGISTER.md)

- One test case for each of the 76 acceptance criteria in [BUSINESS_ANALYSIS_v1](../01-business/BUSINESS_ANALYSIS_v1.md) §7 (TC-01 to TC-76), and one for each quality requirement and delivery check (TC-77 to TC-95).
- These cases were written after the automated tests, which were built with each task. The steps and data are in the tests; this page says what each one proves.
- **Evidence** names the test files and how many of their tests cover the criterion. "(E2E)" is a browser test in `apps/web/e2e`; the others are unit or API tests. The links to real tests and their results were checked by a script against the runs of 2026-12-22; the browser rows show the runs of 2026-12-23.
- Unless a row says otherwise: the preconditions are a fresh test database with the test accounts, signed in as Administrator, and the actual result equals the expected one.
- Priority follows impact × likelihood ([test-engineering.md](../../methodology/references/test-engineering.md)).

## Summary
**95 test cases: 91 passed (one of them with a gap), 0 failed, 4 not run.**
- TC-71 failed in the first run (B-26, date format in the filters) and passed in the retest after the fix.
- Not run: TC-81 Safari, TC-88 real phone, TC-91 first Administrator by a person, TC-95 BO visual review.

## Traceability
Feature → task → test case → bug. Release: v1.0, not released yet.

| Feature | Tasks | Test cases | Bugs |
|---|---|---|---|
| F-01 Sign in and sign out | T-05, T-16 | TC-01 to TC-06 | B-04, B-05, B-06, B-08, B-10, B-18, B-39, B-46, B-48, B-49 |
| F-02 Manage user accounts | T-07, T-23 | TC-07 to TC-15 | B-07, B-09, B-43, B-45, B-47, B-59, B-60 |
| F-03 Manage categories | T-08, T-22 | TC-16 to TC-22 | B-19, B-20, B-43, B-59, B-64 |
| F-04 Register an asset | T-09, T-11, T-19 | TC-23 to TC-31 | B-01, B-03, B-15, B-16, B-32, B-33, B-41, B-44, B-50, B-57 |
| F-05 Nearby-asset warning | T-10, T-11, T-13, T-19 | TC-32 to TC-39 | B-02, B-34, B-36, B-65 |
| F-06 Edit an asset | T-13, T-19 | TC-40 to TC-45 | B-31, B-41, B-50 |
| F-07 Delete an asset | T-13, T-18 | TC-46 to TC-49 | B-35 |
| F-08 Asset map | T-12, T-17 | TC-50 to TC-53 | B-11, B-17, B-22, B-29, B-51, B-55, B-56, B-70 |
| F-09 Asset list | T-12, T-17 | TC-54 to TC-55 | B-11, B-12 |
| F-10 Search and filters | T-12, T-17 | TC-56 to TC-62 | B-26, B-27, B-29, B-52, B-53, B-54, B-55, B-57 |
| F-11 Asset details | T-12, T-18 | TC-63 to TC-64 | B-13, B-14, B-35, B-41 |
| F-12 Dashboard | T-14, T-21 | TC-65 to TC-67 | B-23, B-58, B-63 |
| F-13 Language and direction | T-15 | TC-68 to TC-71 | B-26, B-27, B-20, B-21, B-61 |
| F-14 Use the device location (Could) | T-20 | TC-72 to TC-75 | B-31 |
| F-15 Take the photo with the camera (Could) | T-20 | TC-76 | none |

B-24, B-25, B-28, B-30, B-37, B-38, B-40, B-42, B-62 and B-66 to B-69 belong to TC-88, TC-90 and TC-92 (delivery).

## Test cases
### F-01 Sign in and sign out (priority: High)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-01 | AC-01.1 | Decision table | Open any page or call any API route signed out | Sent to sign-in, then back to the requested page; every protected route answers 401 with no data | `matrix`, `auth`, `shell (E2E)`: 23 passed | Passed |
| TC-02 | AC-01.2 | Use case | Sign in with a correct Administrator or Viewer account | Signed in with that role's screens and permissions | `auth`, `shell (E2E)`: 5 passed | Passed |
| TC-03 | AC-01.3 | Equivalence | Sign in to a deactivated account | Refused; told only when the password is right | `auth`, `shell (E2E)`: 4 passed | Passed |
| TC-04 | AC-01.4 | Equivalence, error guessing | Wrong password; unknown username; repeated failures | Same generic refusal, logged without the password; 429 after 5 failures | `auth`, `shell (E2E)`: 6 passed | Passed |
| TC-05 | AC-01.5 | State transition | Sign out, then reuse the old session | Session ended; protected pages ask for sign-in | `auth`, `shell (E2E)`: 3 passed | Passed |
| TC-06 | AC-01.6 | Equivalence | "Ali.Saleh" as "ali.saleh"; password in another letter case | Username ignores case, password does not | `auth`, `users`: 2 passed | Passed |

### F-02 Manage user accounts (priority: High)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-07 | AC-02.1 | Use case | Create an Administrator or Viewer account | The account signs in with that role | `users`, `users (E2E)`: 3 passed | Passed |
| TC-08 | AC-02.2 | State transition | Edit data and role; deactivate a user who is signed in; activate again | Saved; the open session ends at the next request | `auth`, `users`, `flows (E2E)`, `users (E2E)`: 12 passed | Passed |
| TC-09 | AC-02.3 | Use case | Reset another user's password | Old password and open session stop working, new password works | `auth`, `users`, `users (E2E)`: 6 passed | Passed |
| TC-10 | AC-02.4 | Decision table | Deactivate or change the role of the own account | Refused with the reason | `users`, `users (E2E)`: 3 passed | Passed |
| TC-11 | AC-02.5 | Error guessing (race) | Two Administrators demote each other at the same moment | Exactly one succeeds; an active Administrator always remains | `users`, `users (E2E)`: 3 passed. The reason for another user's account cannot be reached from the screen (PR #24) | Passed |
| TC-12 | AC-02.6 | Decision table | Look for a delete action, in the API and on the screen | None exists | `users`, `users (E2E)`: 3 passed | Passed |
| TC-13 | AC-02.7 | Decision table | A Viewer opens Users or calls the users API | Refused (403) | `matrix`, `users (E2E)`: 14 passed | Passed |
| TC-14 | AC-02.8 | Review of logs | Create, change role, deactivate, activate, reset password | Security event with actor and target, no password | `users`: 3 passed | Passed |
| TC-15 | AC-02.9 | Boundary value | Username 2/3/30/31 characters, space, Arabic, letter-case duplicate; full name 100/101 | Invalid values refused with the reason, nothing saved | `001_init`, `users`, `users (E2E)`: 14 passed | Passed |

### F-03 Manage categories (priority: Medium)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-16 | AC-03.1 | Use case | Add a category with both names | Offered for assets and filters and listed on the dashboard, in the interface language | `categories`, `categories (E2E)`, `dashboard (E2E)`: 5 passed | Passed |
| TC-17 | AC-03.2 | Equivalence | One name missing or blank | Not saved; error on the field | `categories`, `categories (E2E)`: 4 passed | Passed |
| TC-18 | AC-03.3 | Decision table | Duplicate Arabic or English name, on add and on rename | Refused; the duplicate name is identified | `categories`, `categories (E2E)`: 5 passed | Passed |
| TC-19 | AC-03.4 | Decision table | Delete a category used by an active asset, or only by a deleted one | Refused with the reason | `categories`, `001_init`, `categories (E2E)`, `flows (E2E)`: 8 passed | Passed |
| TC-20 | AC-03.5 | Use case | Delete a category with no assets | No longer listed | `categories`, `categories (E2E)`, `flows (E2E)`: 7 passed | Passed |
| TC-21 | AC-03.6 | Use case | Rename a category that has assets | Assets show the new name; numbers unchanged | `read`, `categories (E2E)`: 3 passed | Passed |
| TC-22 | AC-03.7 | Decision table | A Viewer adds, edits or deletes a category | Refused (403); no link to the screen | `matrix`, `categories (E2E)`: 14 passed | Passed |

### F-04 Register an asset (priority: High)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-23 | AC-04.1 | Use case | Register with name, category, status and a point on the map | Saved with a new number and date; on the map, list and dashboard | `create`, `dashboard (E2E)`, `flows (E2E)`, `register (E2E)`: 9 passed | Passed |
| TC-24 | AC-04.2 | Equivalence | Missing name, category, status or location | Not saved; each missing field identified | `create`, `assetForm`, `assets`, `register (E2E)`: 5 passed | Passed |
| TC-25 | AC-04.3 | Boundary value | Name 100/101, notes 1,000/1,001 | At the limit accepted, one more refused | `create`, `assetForm`, `assets`, `register (E2E)`: 6 passed | Passed |
| TC-26 | AC-04.4 | Boundary value, equivalence | Photo of exactly 5 MB and one byte more; text file named .jpg; PNG named .jpg | Accepted at the limit; larger or not JPG/PNG refused with the reason | `create`, `assetForm`, `contracts`: 4 passed | Passed |
| TC-27 | AC-04.5 | Equivalence, boundary | Cities, an island, sea points, other countries, both sides of the land border | Outside the Kingdom refused with the reason, inside accepted | `create`, `boundary`, `register (E2E)`: 16 passed | Passed |
| TC-28 | AC-04.6 | Decision table | Same category within 10 m on save | Warning shown before the asset is saved | `create`, `register (E2E)`: 3 passed | Passed |
| TC-29 | AC-04.7 | Error guessing (lost response, race) | Same request again, in sequence, in parallel, and after the response is lost | One asset only; the input is kept | `create`, `register (E2E)`: 6 passed | Passed |
| TC-30 | AC-04.8 | Equivalence | Send a number or registration date on create or edit | Refused | `create`, `update-delete`, `assets`: 3 passed | Passed |
| TC-31 | AC-04.9 | Equivalence | Arabic, English and mixed name and notes | Kept as typed | `create`, `assets`: 2 passed | Passed |

### F-05 Nearby-asset warning (priority: High)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-32 | AC-05.1 | Boundary value | Same category at 0, 9.99 and 10.00 m, five regions | Warning with number, name, status and distance | `nearby`, `register (E2E)`: 14 passed | Passed |
| TC-33 | AC-05.2 | Boundary value | Same category at 10.01 m, five regions | No warning | `nearby`: 5 passed | Passed |
| TC-34 | AC-05.3 | Decision table | Other category within 10 m | No warning | `nearby`, `register (E2E)`: 3 passed | Passed |
| TC-35 | AC-05.4 | Decision table | Deleted neighbour within 10 m | No warning | `nearby`: 1 passed | Passed |
| TC-36 | AC-05.5 | Use case | On the warning, choose Back, or Save anyway | Back keeps the input and saves nothing; Save anyway saves without a reason | `create`, `assets`, `register (E2E)`: 4 passed | Passed |
| TC-37 | AC-05.6 | Decision table | Edit the location or the category next to another asset | The check runs; the asset itself is never listed | `update-delete`, `nearby`: 3 passed | Passed |
| TC-38 | AC-05.7 | Decision table | Edit only name, status, notes or photo | The check does not run | `update-delete`, `register (E2E)`: 3 passed | Passed |
| TC-39 | AC-05.8 | Independent oracle | Distances in five regions against GeographicLib | Same within 1 mm | `nearby`: 15 passed | Passed |

### F-06 Edit an asset (priority: High)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-40 | AC-06.1 | Use case | Change name, status, notes and category; replace and remove the photo | New values shown in details, list and search | `update-delete`, `flows (E2E)`: 7 passed. Photo replace and remove are proved at API level only | Passed |
| TC-41 | AC-06.2 | Decision table | Edit to a point outside the Kingdom, or near another asset | Same rules as registration | `update-delete`: 3 passed | Passed |
| TC-42 | AC-06.3 | Equivalence | Change the category | Number and registration date unchanged | `update-delete`: 1 passed | Passed |
| TC-43 | AC-06.4 | Review | Look for old values after an edit | No history kept or shown: the schema has no history table and the API returns current values only | `update-delete`, `001_init`: 2 passed. By review of the schema | Passed |
| TC-44 | AC-06.5 | Error guessing (race) | Two editors save from the same version | The second is refused, its input kept, current data shown | `update-delete`, `register (E2E)`: 4 passed | Passed |
| TC-45 | AC-06.6 | Decision table | A Viewer edits an asset | Refused (403); no Edit button | `matrix`, `update-delete`, `register (E2E)`: 6 passed | Passed |

### F-07 Delete an asset (priority: High)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-46 | AC-07.1 | Use case | Delete an asset after the confirmation | Gone from search, list, map, dashboard and nearby check | `update-delete`, `details (E2E)`, `flows (E2E)`: 7 passed | Passed |
| TC-47 | AC-07.2 | State transition | Open or delete a deleted asset; register another | Not found; the number is not reused | `update-delete`, `details (E2E)`: 3 passed | Passed |
| TC-48 | AC-07.3 | Decision table | Category used only by a deleted asset | Still "in use" | `update-delete`, `001_init`: 2 passed | Passed |
| TC-49 | AC-07.4 | Decision table | A Viewer deletes an asset | Refused (403); no Delete button | `matrix`, `update-delete`, `details (E2E)`: 6 passed | Passed |

### F-08 Asset map (priority: Medium)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-50 | AC-08.1 | Use case | Open the map with active assets | Every matching asset is on the map | `read`, `assets (E2E)`: 3 passed | Passed |
| TC-51 | AC-08.2 | Checklist | Look at the markers of each status | Shape and label tell the status, not color alone | `components`, `assets (E2E)`: 4 passed | Passed |
| TC-52 | AC-08.3 | Use case | Select an asset on the map | Its details are shown | `assets (E2E)`: 2 passed | Passed |
| TC-53 | AC-08.4 | Performance | Open the map with 10,000 assets | Usable, within 3 s | [perf report](perf-2026-12-22.md) | Passed |

### F-09 Asset list (priority: Medium)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-54 | AC-09.1 | Use case | Compare the list with the map | Same set | `read`, `assets (E2E)`: 3 passed | Passed |
| TC-55 | AC-09.2 | Use case | Select an asset in the list, by mouse and by keyboard | Its details are shown | `a11y (E2E)`, `flows (E2E)`: 5 passed | Passed |

### F-10 Search and filters (priority: Medium)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-56 | AC-10.1 | Equivalence | Search by part of a name or number ("105") | Contains match: finds 105 and 1050 | `read`, `assets (E2E)`: 5 passed | Passed |
| TC-57 | AC-10.2 | Decision table | Category, status, date range and search together | Combined with AND | `read`, `assets`, `assets (E2E)`: 4 passed | Passed |
| TC-58 | AC-10.3 | Equivalence | "احمد", "مبنى", "حديقه", tatweel, diacritics | Finds the equal spellings | `read`, `contracts`, `assets (E2E)`: 9 passed | Passed |
| TC-59 | AC-10.4 | Use case | Apply filters and compare the list with the map | Same assets in both | `assets (E2E)`: 4 passed | Passed |
| TC-60 | AC-10.5 | State transition | Search for a deleted asset | Not found | `read`, `update-delete`: 2 passed | Passed |
| TC-61 | AC-10.6 | Checklist | Digits in both languages | Shown as 123 | `format`, `components (E2E)`: 5 passed. Typing Arabic-Indic digits is tested in the date fields only | Passed |
| TC-62 | AC-10.7 | Boundary value | Range edges at 23:59:59 and 00:00 Riyadh time; one bound only; start after end | Both days included; reversed range refused with a message | `read`, `assets`, `assets (E2E)`: 8 passed | Passed |

### F-11 Asset details (priority: Medium)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-63 | AC-11.1 | Use case | Open the details of an asset with every field | All fields, photo and DD/MM/YYYY date | `read`, `details (E2E)`: 3 passed | Passed |
| TC-64 | AC-11.2 | Decision table | Open the same details as a Viewer | Same data, no Edit or Delete | `read`, `details (E2E)`: 3 passed | Passed |

### F-12 Dashboard (priority: Medium)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-65 | AC-12.1 | Use case | Open the dashboard, also on an empty system | Total, by category and by status, zeros included | `dashboard`, `dashboard (E2E)`: 3 passed | Passed |
| TC-66 | AC-12.2 | State transition | Register, delete, change status, change category | Numbers follow; the sums agree | `dashboard`, `dashboard (E2E)`, `details (E2E)`: 6 passed | Passed |
| TC-67 | AC-12.3 | Decision table | Open as Administrator and as Viewer | Both see it | `matrix`, `dashboard`: 4 passed | Passed |

### F-13 Language and direction (priority: Medium)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-68 | AC-13.1 | Use case | First visit | Arabic, right to left | `i18n`, `components (E2E)`: 3 passed | Passed |
| TC-69 | AC-13.2 | State transition | Switch language, reload | The choice is kept on the device | `i18n`, `components (E2E)`, `shell (E2E)`: 5 passed | Passed |
| TC-70 | AC-13.3 | Use case | Categories and asset names in both languages | Category in the interface language, asset text as entered | `create`, `categories (E2E)`, `flows (E2E)`: 7 passed | Passed |
| TC-71 | AC-13.4 | Checklist | Dates and digits on every screen, both languages | DD/MM/YYYY and Western digits | `format`, `components (E2E)`, `details (E2E)`, `assets (E2E)`: filter dates typed and shown in both languages | Passed after fix ([B-26](BUG_REGISTER.md)) |

### F-14 Use the device location (GPS) (priority: Medium)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-72 | AC-14.1 | Use case | Use the device location, then move the point | Point set and still movable | `location-camera (E2E)`: 2 passed. Simulated location; real device not run (TC-88) | Passed |
| TC-73 | AC-14.2 | Equivalence | Low accuracy | Information only, saving allowed | `location-camera (E2E)`: 2 passed. Simulated location | Passed |
| TC-74 | AC-14.3 | Error guessing | Permission denied; location unavailable | Message; the point can be set on the map | `location-camera (E2E)`: 4 passed | Passed |
| TC-75 | AC-14.4 | Decision table | Save a point that came from the device | Boundary and nearby rules apply as usual | `create`, `location-camera (E2E)`: 4 passed. By the shared save path; no test starts from a device point outside the Kingdom | Passed |

### F-15 Take the photo with the camera (priority: Low)

| ID | AC | Technique | Condition and data | Expected | Automated evidence | Status |
|---|---|---|---|---|---|---|
| TC-76 | AC-15.1 | Use case | Take a photo on a phone | Camera input offered with preview; file upload remains | `location-camera (E2E)`: 2 passed. Simulated camera; real device not run (TC-88) | Passed |

### Quality requirements and delivery

| ID | NFR | Condition | Expected | Evidence | Status |
|---|---|---|---|---|---|
| TC-77 | NFR-01, NFR-02 | 10,000 assets, 50 accounts, desktop and simulated Fast 4G phone | Pages within 3 s, search within 2 s | [Performance report](perf-2026-12-22.md) | Passed |
| TC-78 | NFR-03 | Full E2E suite on installed Microsoft Edge 159 | No failure | 266 passed, 4 skipped by design | Passed |
| TC-79 | NFR-03 | Full E2E suite on installed Google Chrome 159 | No failure | 266 passed, 4 skipped by design | Passed |
| TC-80 | NFR-03 | E2E suite on installed Mozilla Firefox 160, desktop size | No failure | 119 passed, 16 not run: the test tool cannot do them on Firefox ([why](TEST_REPORT_v1.md#browsers)) | Passed with gap |
| TC-81 | NFR-03 | Safari | No failure | No Apple device available. Known limit of v1.0, no longer blocking (DEC-99) | **Not run** |
| TC-82 | NFR-04 | Main flows at 390×844 with touch | An Administrator can register and manage assets | `flows`, `register`, `users`, `categories` (E2E), phone size, emulated in Edge and Chrome | Passed |
| TC-83 | NFR-06 | axe WCAG 2.1 A/AA on every screen, both languages; keyboard only sign-in, register, search and select | No serious or critical finding | `a11y`, `shell`, `register` (E2E) | Passed |
| TC-84 | NFR-07 | Every API route as anonymous, Viewer and Administrator; foreign Origin; session limits; script in a name | Refused by default; text stays text | `matrix`, `auth`, `app`; `assets` (E2E) XSS | Passed |
| TC-85 | NFR-08 | Sign-in, failures and account changes | Logged, never with a password or token | `auth`, `users`, `app` | Passed |
| TC-86 | NFR-09 | Lost response, parallel retries, two editors, failed photo write | Input kept, no duplicate, no silent overwrite, no orphan row | `create`, `update-delete`; `register` (E2E) | Passed |
| TC-87 | NFR-10 | Distances against GeographicLib; border and coast points | Within 1 mm; correct side of the border | `nearby`, `boundary` | Passed |
| TC-88 | NFR-04, F-01, F-14, F-15 | A real phone over the HTTPS address: sign in, use my location, take a photo, save | Works as on the desktop | Needs a person with the phone (DEC-88) | **Not run** |
| TC-89 | NFR-11 | Which outside hosts the page may load images from | Only the map tile host; no asset data sent | `app`: CSP and referrer test. Since B-70 the site's address (origin only) is sent to the map host | Passed |
| TC-90 | NFR-12 | Fresh clone, started by the README | App healthy, sample data loaded | [Readiness report](../06-release/READINESS_v1.0.md) | Passed |
| TC-91 | NFR-12 | First Administrator with `admin:create` on that clean run | Account created from the hidden prompt | Needs a person at a terminal (DEC-79). The command's logic is covered by `admin-cli` | **Not run** |
| TC-92 | NFR-13 | Backup, wipe, restore; refuse a system that is not empty | Rows and photos equal | [Restore drill](restore-drill-2026-12-22.md); `delivery-drill.sh`; CI job `image` | Passed |
| TC-93 | NFR-05 | Same texts in both languages; direction; language kept | Complete in Arabic and English | `i18n`, `components`, `format`; `shell`, `flows` (E2E). Date format: see TC-71 | Passed |
| TC-94 | PS §5.2 | 64 requests with success and error cases, answers compared with the OpenAPI document | Expected status and code; body matches the schema | `npm run test:api-collection` (Postman CLI 1.73): 183 checks passed | Passed |
| TC-95 | NFR-14 | Visual review of the design by the BO | Approved | No approval is recorded (DEC-61) | **Not run** |
