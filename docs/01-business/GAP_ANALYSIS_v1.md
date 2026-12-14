# Gap Analysis v1 — Business Requirements vs. BO Questions

> **Date:** 2026-12-14 · **Method:** `geo-business-consultant` skill, Mode 1 (find gaps) and Mode 2 (write questions), run by Claude.
> **Inputs:** [`BUSINESS_REQUIREMENTS.md`](../00-assignment/BUSINESS_REQUIREMENTS.md) (BR-1…BR-7), [`VERBAL_GUIDANCE.md`](../00-assignment/VERBAL_GUIDANCE.md), [`BO_QUESTIONS_v1.md`](BO_QUESTIONS_v1.md) (Q-01…Q-41 before this pass), [`research/RESEARCH_NOTES.md`](research/RESEARCH_NOTES.md).
> **Why this pass:** the first 41 questions were written directly in chat before the project skills existed. This pass applies the skill to the same file so Phase 01 has a recorded, repeatable analysis.
> **Result:** 10 new questions (Q-42…Q-51, none 🔴), 2 recommendations revised (Q-28, Q-33), 1 item added to the deferred list. Both the English source and the Arabic client copy were updated.

## 1. Coverage: every requirement line → questions

For each line the skill asks: who, what data, what rules, limits, errors, Arabic/English, mobile, permissions, history, deletion.

| BR | Line | Covered by | Gap found in this pass |
|---|---|---|---|
| BR-1 | Inventory assets, record data and locations, track condition | Q-01, Q-16 | Replacing an asset → **Q-42** |
| BR-2 | Two user types | Q-05, Q-06, Q-09 | — |
| BR-2 | Administrator: manage assets and categories, view all data and indicators | Q-05, Q-09, Q-08 | — |
| BR-2 | Viewer: view, search, browse on map, no modification | Q-08 | List view → **Q-46**; reporting by viewers → deferred (scope change) |
| BR-3 | Register and manage assets | Q-05, Q-11, Q-32 | — |
| BR-3 | Asset number | Q-10 | — |
| BR-3 | Asset name, notes | Q-11, Q-12 | — |
| BR-3 | Category | Q-20, Q-21 | — |
| BR-3 | Status (3 values) | Q-15, Q-16 | Reason for a status change → **Q-44**; bulk change → **Q-43** |
| BR-3 | Geographic location | Q-18, Q-19, Q-22, Q-23, Q-26 | — |
| BR-3 | Asset photo | Q-11, Q-13 | — |
| BR-3 | Registration date | Q-14 | — |
| BR-3 | Add, edit, delete | Q-17, Q-18 | Duplicates found later → **Q-45** |
| BR-4 | Manage categories (poles, trees, signboards) | Q-20, Q-21, Q-40 | — |
| BR-5 | Set location when registering | Q-22, Q-23 | — |
| BR-5 | Display all assets | Q-25, Q-28, Q-34 | — |
| BR-5 | Distinguish by status | Q-28 | Color-only conflicts with Q-36 → **Q-28 revised** |
| BR-5 | Show data when selected | Q-08 | — |
| BR-5 | Search and filtering | Q-27 | — |
| BR-5 | Identify nearby assets to avoid duplicates | Q-24, P-01 | — |
| BR-6 | Total, by category, by status | Q-29, Q-30 | Category × status → **Q-47** |
| BR-7 | Web application | Q-35 | Browsers and devices → **Q-49** |
| BR-7 | Arabic and English | Q-12, Q-31 | Arabic digits → **Q-48** |
| BR-7 | Desktop and mobile browsers | Q-32 | **Q-49** |
| BR-7 | Used within Saudi Arabia | Q-26, Q-35, Q-36, Q-37 | — |
| BR-7 | 50 users, 10,000 assets | Q-33, Q-34 | Q-33 recommendation was worded as an assumption → **Q-33 revised** |
| BR-7 | Simple, easy UX | Q-31, Q-46 | Help at delivery → **Q-51** |
| BR-7 | Data protection and permissions | Q-07, Q-08, Q-37 | Backup and recovery → **Q-50** |

Delivery and approval (not in the BR, from the verbal guidance): Q-38…Q-41.

## 2. Scenarios walked through

Each scenario was traced through the requirements and the existing questions. Where an answer was missing, a question was written.

| # | Scenario | Already answered by | Result |
|---|---|---|---|
| S1 | A surveyor registers a pole in the field on a phone with weak signal | Q-05, Q-22, Q-23, Q-32 | Covered |
| S2 | A new pole is placed 3 m from an existing pole of the same category | Q-24, P-01 | Covered |
| S3 | A pole is knocked down and replaced in the same spot | — | **Q-42** |
| S4 | After a storm, 80 assets are out of service | — | **Q-43** |
| S5 | A maintenance team opens an asset marked "Needs maintenance" and needs to know why | Q-16 (who/when) | **Q-44** (why) |
| S6 | Two records of the same tree are discovered a month later | Q-24 (prevention only) | **Q-45** |
| S7 | A viewer looks for asset `LGT-000123` by number on a phone | Q-27 | **Q-46** (list view) |
| S8 | A manager asks "how many signboards are out of service?" | Q-29 | **Q-47** |
| S9 | An administrator types an asset number in Arabic-Indic digits and search finds nothing | Q-27 (letters only) | **Q-48** |
| S10 | A field user has an older iPhone with Safari | — | **Q-49** |
| S11 | The server fails; how much data is lost and how fast is it back? | Q-37 (protection only) | **Q-50** |
| S12 | A new administrator joins after delivery | Q-06, Q-09 | **Q-51** (user guide) |
| S13 | A category with 500 assets is no longer used | Q-21 | Covered |
| S14 | An asset is moved by mistake | Q-18, Q-16 | Covered |
| S15 | A color-blind user reads status on the map | Q-28, Q-36 (conflicting) | **Q-28 revised** |
| S16 | A viewer in the field sees a broken light and wants to report it | — | Not asked as a question: it changes the Viewer's role in BR-2. Listed under "Deferred" so the BO can raise it |

## 3. Consistency fixes

| Item | Problem | Change |
|---|---|---|
| Q-28 | Recommended status by color alone, while Q-36 recommends not relying on color alone | Status also shown by marker shape or label |
| Q-33 | "We treat it as the total" read as an assumption already made | Rephrased as a recommendation that asks the BO to confirm |

## 4. Considered and not added

To keep the list focused (the skill warns that a long list reads as padding), these were checked and left out:

| Topic | Why not a question now |
|---|---|
| Concurrent edits by two administrators | Technical design (Phase 03), not a business rule |
| Asset name uniqueness | Covered in effect by unique asset numbers (Q-10); duplicates by location in Q-24 |
| Field length limits | Set in the spec with reasonable defaults and validated in tests; not a BO decision |
| Time zone | Single country (BR-7); fixed to Saudi time |
| Disabled users' history | Kept by the change history (Q-16); no new decision |

## 5. Not yet done

- Independent review of the updated questions by Codex (read-only), as planned in the methodology.
- Human Owner review before sending (both files are still Draft v1, not sent).
