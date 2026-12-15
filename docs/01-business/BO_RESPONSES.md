# BO Response Tracker (Phase 01)

> **Purpose:** track the Business Owner's replies to the submitted questionnaire, one row per question or proposal, until the Approved Business can be written. Skill: `geo-business-consultant` (Mode 4).
> **Submitted package:** questionnaire in [`BO_QUESTIONS_v1.md`](BO_QUESTIONS_v1.md) and [`client-copy-ar/BO_QUESTIONS_v1_AR.md`](client-copy-ar/BO_QUESTIONS_v1_AR.md). The submission record (date, commit, version and its limitation) is in [`SUBMISSION_READINESS_v1.md`](SUBMISSION_READINESS_v1.md).
> **2026-12-14: the BO answered all 52 questions and 7 proposals in one written reply.** Each answer is recorded as a decision (DEC-10–DEC-68 in [`decisions-log.md`](../decisions-log.md)); the original reply is kept privately. Contradiction check: no answer conflicts with the official text, an earlier decision or another answer. Two small follow-up questions (Q-53, Q-54) are raised in the Business Analysis document, to be confirmed with its approval.

## How replies are recorded

1. The Human Owner passes on the reply in any form: a written message, an email, an approved meeting summary, or a GitHub comment. Keep the original in an authorized private place; do not paste credentials, personal data, real asset locations or internal policies here.
2. Claude records, per ID: a short sanitized summary of the answer, the date, the channel, and who answered (the authorized decision maker per Q-39).
3. **Conflict check before anything else:** compare the answer with the official requirements, with earlier answers (DEC-xx) and with dependent questions (column *Depends on*). A conflict sets the row to *Conflicting response* and becomes a follow-up question; nothing is overwritten.
4. A clear answer becomes a `DEC-xx` row in [`docs/decisions-log.md`](../decisions-log.md) (decision, alternatives, reason, approved by). "As you recommend" records the recommended option and says so.
5. A new ambiguity becomes a follow-up question with the next free number (Q-53 onward); existing IDs are never renumbered.
6. When all 🔴 questions and the 🟡 questions needed for design are *Approved*, *Rejected* or *Deferred*, Claude writes the Approved Business (features F-xx with acceptance criteria) from the official requirements plus the recorded decisions only; Codex reviews it read-only; the BO approves the complete document once, by version; then the Phase 01 gate (`phase-gate`) is run again.

**States:** Submitted → Awaiting response → (Clarification required | Answer received) → Approved / Rejected / Deferred; *Conflicting response* when an answer contradicts the requirements, an earlier decision or another answer.

## Reply template (copy one line per answer)

```text
ID: Q-24c        Answer (sanitized summary): ...        Date: YYYY-MM-DD
Channel: email / message / approved meeting summary / GitHub comment        Answered by: ...
Private evidence location: (not published)        Notes / follow-up: ...
```

## Questions

| ID | Pri. | Topic | Subitems | Related BR | Depends on | Status | Answer (sanitized) | Date | Decided by | DEC / evidence | Scope impact | Follow-up |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Q-01 | 🔴 | System boundaries | — | BR-1 | — | Approved | Scope is the asset inventory only: asset data, location and condition. Maintenance and work orders are future development. | 2026-12-14 | Business Owner | DEC-10 | In scope; maintenance → Future | — |
| Q-02 | 🟡 | Geographic coverage | a–b | BR-5 | — | Approved | All of Saudi Arabia. Registering an asset outside the Kingdom is blocked. No client boundary file is assumed; a suitable boundary source is chosen in Engineering… | 2026-12-14 | Business Owner | DEC-11 | In scope; boundary source → Phase 03 | — |
| Q-03 | 🟡 | Existing data | — | Existing data | — | Approved | No real data to import. Suitable synthetic test data is created. | 2026-12-14 | Business Owner | DEC-12 | No import (P-05 → Future) | — |
| Q-04 | 🟡 | Integration | — | Existing data | — | Approved | No external integrations in this version. | 2026-12-14 | Business Owner | DEC-13 | No integration | — |
| Q-05 | 🔴 | Who actually registers assets? | — | BR-2 | — | Approved | Two roles only, Administrator and Viewer. Registering, editing and deleting assets is for the Administrator. A field-surveyor or data-entry role is future development. | 2026-12-14 | Business Owner | DEC-14 | In scope; extra roles → Future | — |
| Q-06 | 🔴 | Account creation | — | BR-2 | — | Approved | Accounts are created and managed by an Administrator inside the system. No self-registration, Active Directory or Nafath. | 2026-12-14 | Business Owner | DEC-15 | In scope | Q-53 (account data) |
| Q-07 | 🟡 | Login and security | a–b | BR-7 | — | Approved | Password, session and login-attempt policies are proposed in Engineering Planning. No organizational policy is imposed. | 2026-12-14 | Business Owner | DEC-16 | Policy values → Phase 03 | — |
| Q-08 | 🔴 | What can the Viewer see? | — | BR-2 | Q-13, Q-37 | Approved | The Viewer can see all assets, their data, photos and notes, the map, search, filters and the dashboard, for all areas. The Viewer cannot add, edit or delete, or… | 2026-12-14 | Business Owner | DEC-17 | In scope | — |
| Q-09 | 🟡 | Administrators | a–b | BR-2 | Q-06 | Approved | Several Administrators are allowed. An Administrator can create accounts, edit their data and role, activate and deactivate them, and reset other users' passwords.… | 2026-12-14 | Business Owner | DEC-18 | In scope; concurrency method → Phase 03 | — |
| Q-10 | 🔴 | Asset number and name | a–c | BR-3 | — | Approved | The asset number is generated automatically, unique, and never changes, even when the category changes. No number format is imposed. No legacy reference number. Asset… | 2026-12-14 | Business Owner | DEC-19 | In scope | — |
| Q-11 | 🔴 | Mandatory fields | — | BR-3 | — | Approved | Mandatory: asset name, category, status, location. Generated: asset number, registration date. Optional: photo, notes. Asset name at most 100 characters; notes at… | 2026-12-14 | Business Owner | DEC-20 | In scope | — |
| Q-12 | 🟡 | Data language | — | BR-3, BR-7 | — | Approved | Asset name and notes are one field each, in any language. Category names are required in Arabic and in English. | 2026-12-14 | Business Owner | DEC-21 | In scope | — |
| Q-13 | 🟡 | Asset photo | — | BR-3 | — | Approved | One optional photo per asset, JPG or PNG, at most 5 MB. Upload from a file is required; using the camera is an optional enhancement. The photo need not be taken at… | 2026-12-14 | Business Owner | DEC-22 | In scope; camera = optional | — |
| Q-14 | 🟡 | Registration date | a–b | BR-3 | — | Approved | The registration date is generated automatically and cannot be edited. Gregorian calendar, format DD/MM/YYYY, Riyadh time. Hijri is not required. | 2026-12-14 | Business Owner | DEC-23 | In scope | — |
| Q-15 | 🟡 | Statuses | — | BR-3 | — | Approved | Three fixed statuses as in the official text; no status management. The status is chosen when the asset is registered. | 2026-12-14 | Business Owner | DEC-24 | In scope | — |
| Q-16 | 🔴 | Condition tracking and change history | — | BR-1 | Q-18, Q-42, Q-43 | Approved | Keep the asset's current state only. Status history and full change history are future development. Technical and security logs suitable for operation and protection… | 2026-12-14 | Business Owner | DEC-25 | History → Future; technical/security logs in scope | — |
| Q-17 | 🔴 | Deletion | a–b | BR-3 | — | Approved | Assets are soft-deleted and excluded from search, lists, map, indicators and the nearby-asset check. Managing or restoring deleted assets is out of scope. | 2026-12-14 | Business Owner | DEC-26 | In scope; restore → Future | — |
| Q-18 | 🟢 | Moving an asset's location | — | BR-3 | Q-16 | Approved | The Administrator can change an asset's location; the Kingdom boundary and the nearby-asset check are re-applied when relevant. Previous locations are not kept. | 2026-12-14 | Business Owner | DEC-27 | In scope | — |
| Q-19 | 🟡 | Location geometry | — | BR-3 | Q-42, Q-52 | Approved | Assets are points only in this version. | 2026-12-14 | Business Owner | DEC-28 | In scope | — |
| Q-42 | 🟡 | Replacing an asset | — | BR-1 | Q-16, Q-17, Q-24 | Approved | A replacement is a new asset with a new number; the old asset's status is changed or it is deleted, as the user needs. No separate replacement workflow. | 2026-12-14 | Business Owner | DEC-51 | In scope | — |
| Q-43 | 🟢 | Changing the status of many assets at once | — | BR-3 | — | Approved | Bulk update is future development. | 2026-12-14 | Business Owner | DEC-52 | Future | — |
| Q-44 | 🟢 | Note when the status changes | — | BR-3 | — | Approved | No separate reason is recorded for a status change; the notes field may be used. | 2026-12-14 | Business Owner | DEC-53 | In scope | — |
| Q-20 | 🟡 | Category data | a–c | BR-4 | — | Approved | Category: Arabic name and English name, each unique within its language. One level, no sub-categories or category-specific fields. A category icon may be studied as a… | 2026-12-14 | Business Owner | DEC-29 | In scope; icon → Phase 02 option | — |
| Q-21 | 🔴 | Deleting a category that has assets | — | BR-4 | — | Approved | A category linked to any asset, including deleted assets, cannot be deleted. Categories with no assets can be deleted. | 2026-12-14 | Business Owner | DEC-30 | In scope | — |
| Q-22 | 🔴 | How the location is set | — | BR-5 | Q-23 | Approved | Setting the location on the map is required. Using the device's current location (GPS) is optional, and the location can then be adjusted on the map. The user need… | 2026-12-14 | Business Owner | DEC-31 | In scope; GPS = optional | — |
| Q-23 | 🟡 | Location tolerance | — | BR-5 | Q-24 | Approved | No mandatory GPS accuracy and no special equipment. Showing accuracy and suitable warnings when GPS is used may be proposed, without imposing restrictions. | 2026-12-14 | Business Owner | DEC-32 | Optional with GPS | — |
| Q-24 | 🔴 | Nearby assets (duplicate prevention) | a–g | BR-5 | Q-08 | Approved | Nearby-asset rule: distance 10 m or less; same category only; active (not deleted) assets only; a warning is shown and the Administrator may continue saving; no… | 2026-12-14 | Business Owner | DEC-33 | In scope | — |
| Q-25 | 🟡 | Base map | a–b | BR-5 | — | Approved | Basemap and map library are chosen in Engineering Planning (requirements, performance, cost, usability). No objection to the Esri Hybrid basemap. No paid service… | 2026-12-14 | Business Owner | DEC-34 | Choice → Phase 03 | — |
| Q-26 | 🟡 | Coordinate standards | — | BR-5 | — | Approved | No organizational coordinate system. WGS84 is acceptable for data exchange. Storage, distance calculation and spatial validation are engineering decisions, with… | 2026-12-14 | Business Owner | DEC-35 | Method → Phase 03 | — |
| Q-27 | 🟡 | Search and filtering | a–b | BR-5 | — | Approved | Search by asset name or number. Filters by category, status and registration-date range. Arabic search must be supported appropriately without changing stored data or… | 2026-12-14 | Business Owner | DEC-36 | In scope | Q-54 (search matching) |
| Q-28 | 🟢 | Distinguishing assets on the map | — | BR-5 | Q-36 | Approved | Assets are clearly distinguished by status on the map. Clustering, symbols or shapes besides color are design and engineering decisions (performance, usability). | 2026-12-14 | Business Owner | DEC-37 | In scope | — |
| Q-45 | 🟡 | Duplicates found after registration | — | BR-3 | Q-17, Q-24 | Approved | The Administrator reviews assets and deletes the duplicate. No merge workflow and no restore. | 2026-12-14 | Business Owner | DEC-54 | In scope | — |
| Q-46 | 🟢 | Asset list next to the map | — | BR-2 | — | Approved | Both an asset list and a map are required, with consistent search and filter results. Whether the list sits beside the map or on separate screens is a design decision. | 2026-12-14 | Business Owner | DEC-55 | In scope; layout → Phase 02 | — |
| Q-29 | 🟡 | Interactive indicators | a–b | BR-6 | — | Approved | Dashboard drill-down is a future enhancement, not a current requirement. | 2026-12-14 | Business Owner | DEC-38 | Future | — |
| Q-30 | 🟡 | Export and reports | — | BR-6 | Q-46 | Approved | Excel/CSV export and printed reports are out of the current scope. | 2026-12-14 | Business Owner | DEC-39 | Future | — |
| Q-47 | 🟢 | Dashboard: category by status | — | BR-6 | — | Approved | Dashboard: total assets, distribution by category, distribution by status. Any extra indicator is optional or future. | 2026-12-14 | Business Owner | DEC-56 | In scope (3 indicators) | — |
| Q-31 | 🟢 | Language | — | BR-7 | — | Approved | Arabic by default, switchable to English, with the choice saved on the device; RTL and LTR supported. | 2026-12-14 | Business Owner | DEC-40 | In scope | — |
| Q-32 | 🔴 | Mobile use | a–c | BR-7 | — | Approved | Responsive web application for mobile and desktop browsers. The Administrator can register and manage assets from a phone; the Viewer can view and search. No offline… | 2026-12-14 | Business Owner | DEC-41 | In scope | — |
| Q-33 | 🟡 | The 50 users | a–c | BR-7 | — | Approved | 50 user accounts and 10,000 assets initially. This is not a system maximum and does not mean 50 concurrent users. Growth is studied without unnecessary complexity.… | 2026-12-14 | Business Owner | DEC-42 | NFR; load model → Phase 03 | — |
| Q-34 | 🟡 | Performance expectations | — | BR-7 | Q-33 | Approved | Pages load within 3 s; search and filters respond within 2 s, under documented test conditions and the initial data volume. The measurement method and scenarios are… | 2026-12-14 | Business Owner | DEC-43 | NFR; method → Phase 03 | — |
| Q-35 | 🔴 | Hosting | a–b | BR-7 | — | Approved | Deliver an application that runs and can be tested locally, with documented run instructions. No production hosting, infrastructure or paid service is imposed.… | 2026-12-14 | Business Owner | DEC-44 | In scope: local run | — |
| Q-36 | 🟡 | Accessibility | a–b | BR-7 | — | Approved | Accessibility basics: contrast, keyboard navigation, clear fields and errors, not relying on color alone. No certification or formal audit. | 2026-12-14 | Business Owner | DEC-45 | NFR | — |
| Q-37 | 🔴 | Data classification and protection | a–b | BR-7 | — | Approved | All system data requires login and appropriate permissions. Data and connections are protected. Technical and security logs are required as appropriate; business… | 2026-12-14 | Business Owner | DEC-46 | NFR | — |
| Q-48 | 🟢 | Digits in the Arabic interface | — | BR-7 | — | Approved | Western digits (123) are used consistently, keeping entry, search and display easy in Arabic and English. | 2026-12-14 | Business Owner | DEC-57 | In scope | — |
| Q-52 | 🟡 | Design system and visual identity | — | BR-7 | — | Approved | No visual identity or design system is imposed. A suitable design system is required, with a clear, professional, reusable design and an interactive prototype for… | 2026-12-14 | Business Owner | DEC-61 | Phase 02 | — |
| Q-49 | 🟡 | Supported browsers and devices | — | BR-7 | — | Approved | Support the latest stable versions of Chrome, Edge, Safari and Firefox on their suitable devices. Document which browsers were actually tested; emulation is not… | 2026-12-14 | Business Owner | DEC-58 | NFR / test scope | — |
| Q-50 | 🟡 | Backup, recovery and retention | a–c | BR-7 | Q-35 | Approved | Backup, recovery and retention are proposed in Engineering Planning. No RPO, RTO or production retention policy is imposed. | 2026-12-14 | Business Owner | DEC-59 | Proposal → Phase 03 | — |
| Q-38 | 🔴 | Dates | a–c | Delivery | — | Approved | Complete Business Analysis from these answers and submit it for review and approval. The execution plan and realistic estimates come in Engineering Planning. Do not… | 2026-12-14 | Business Owner | DEC-47 | Process | — |
| Q-39 | 🔴 | Approval | a–c | Delivery | — | Approved | The manager is the Business Owner and approves the business and the engineering plan. Their written replies are the reference for decisions, recorded and linked. The… | 2026-12-14 | Business Owner | DEC-48 | Process / gates | — |
| Q-40 | 🟡 | Sample data | — | Delivery | — | Approved | Suitable synthetic test data is created, covering normal and exceptional cases and the volumes needed for performance tests. | 2026-12-14 | Business Owner | DEC-49 | In scope | — |
| Q-41 | 🟡 | Acceptance criteria | — | Delivery | — | Approved | Acceptance is based on the working application, the requirements and acceptance criteria, test results and evidence. Traceability of features, requirements, tasks,… | 2026-12-14 | Business Owner | DEC-50 | Process | — |
| Q-51 | 🟢 | User guide and training | — | BR-7 | — | Approved | A short user guide may be prepared if useful for delivery. No training sessions are required. | 2026-12-14 | Business Owner | DEC-60 | Optional | — |

## Follow-up questions (raised in Business Analysis v1.0 §12)

| ID | Topic | Status | Answer (sanitized) | Date | Answered by | DEC |
|---|---|---|---|---|---|---|
| Q-53 | User account data | Approved | A: Username + Full Name, no e-mail; username rules and case handling as recorded | 2026-12-15 | Business Owner | DEC-70 |
| Q-54 | Search matching | Approved | A: contains for name and number; Arabic normalization; inclusive Riyadh date range | 2026-12-15 | Business Owner | DEC-71 |

## Proposals

| ID | Proposal | Related BR | Related questions | Status | Reply (Approved / Rejected / Later) | Date | Decided by | DEC / evidence |
|---|---|---|---|---|---|---|---|---|
| P-01 | Smart duplicate review | BR-5 | Q-24 | Approved | Approved: show the nearby assets' data to help the user decide, within the approved nearby-asset rules, without an extra workflow. | 2026-12-14 | Business Owner | DEC-62 |
| P-02 | Capture current location (GPS) | BR-5 | Q-22, Q-23 | Approved (optional) | Approved as an optional enhancement. | 2026-12-14 | Business Owner | DEC-63 |
| P-03 | Asset change history | BR-1 | Q-16 | Deferred | Future development. | 2026-12-14 | Business Owner | DEC-64 |
| P-04 | Safe deletion and restore | BR-3 | Q-17 | Approved in part | Soft delete approved; restore is future development. | 2026-12-14 | Business Owner | DEC-65 |
| P-05 | Excel/CSV import | Existing data | Q-03 | Deferred | Future development. | 2026-12-14 | Business Owner | DEC-66 |
| P-06 | Link indicators to the map | BR-6 | Q-29 | Deferred | Future development. | 2026-12-14 | Business Owner | DEC-67 |
| P-07 | Export search results | BR-6 | Q-30 | Deferred | Future development. | 2026-12-14 | Business Owner | DEC-68 |
