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

## 5. Not yet done (as of the first pass)

- ~~Independent review of the updated questions by Codex (read-only).~~ Done 2026-12-14; see §6.
- Human Owner review before sending (both files are still drafts, not sent).

## 6. Review v1.1 — corrections to this analysis (2026-12-14)

> Codex reviewed the questionnaire read-only (skill: `geo-business-consultant`; verdict: NOT READY, mainly bundled decisions and under-rated priorities). Claude reviewed that report and this analysis with the same skill. Sections 1–4 are kept as written; the corrections below take precedence.

**"Covered" means "a question was drafted", not "resolved".** In §1 and §2, "Covered" means a question exists in the draft questionnaire. No question has been answered, so no business rule in this table is known yet. The current status of each line is in §7.

| Earlier conclusion | Why it does not hold | Change |
|---|---|---|
| §4: name uniqueness is "covered in effect by unique asset numbers" | A unique number says nothing about whether two assets may share a name | New subitem **Q-10c** |
| §4: disabled users' history is "kept by the change history (Q-16)"; §2 S14 relies on Q-16 | Q-16 is a question, and P-03 a proposal. Neither is approved, so they cannot settle another question | Q-18, Q-42, Q-43, Q-45 and Q-50 now say their outcome depends on Q-16 / Q-17 |
| §4: concurrent edits are "technical design, not a business rule" | The mechanism is technical, but whether a later save may silently overwrite an earlier one is a business consequence | New subitem **Q-09b**; the mechanism stays in Phase 03 |
| §4: time zone "fixed to Saudi time" | Reasonable from BR-7 ("used within Saudi Arabia"), but it is our default, not a BO answer | Recorded as a default to state in the Phase 03 spec; not a BO question |
| RESEARCH_NOTES §3: field surveyors registering assets is "a real conflict" with the text | Field surveyors are our hypothesis about the workflow; the text only gives two roles. It is a question, not an established contradiction | Q-05 already asks it as options; wording here corrected |
| Q-08 recommendation: photos and notes are "not personal" | Unsupported: photos may show people or plates (Q-13), and notes are free text | Recommendation now depends on Q-37 and Q-13 |
| Q-24 bundled five decisions | A reply like "Q-24: B" was ambiguous | Subitems **Q-24a–g**, including who may change the distance and restricted areas |
| Q-26 asked about storage CRS | Storage CRS and distance method are Phase 03 decisions (AGENTS.md §4) | Q-26 now asks only about exchange and organizational standards |
| Q-33, Q-34 | Workload and speed were vague or assumed | Q-33a–c ask totals and peak concurrency; Q-34 asks per-action expectations and says how they become test criteria |
| Q-35–Q-37 | Regulations were stated as facts from secondary sources | Rephrased as organizational requirements for the BO to confirm; sources in RESEARCH_NOTES §5 |
| Q-38, Q-39 | Combined "dates" and "channel" in one line | Q-38a–c (current dates) and Q-39a–c (who approves, which written channel, per-answer vs whole-document approval) |
| Q-42–Q-51 | Mix of necessary clarifications and optional extras | Each is labelled *clarification* or *optional addition* |
| New questions proposed by Codex (Q-52 restricted areas, Q-53 concurrent edits, Q-54 external map providers) | Valid, but they fit existing questions | Merged as subitems **Q-24g**, **Q-09b**, **Q-25b**; no new IDs |

Not adopted from the Codex review: splitting Q-11, Q-12, Q-13 and Q-31 further (each is already answerable in one table or line), and making Q-19 🔴 (raised to 🟡 instead: the examples in BR-4 are points).

## 7. Traceability: requirement → gap → question → proposal → research → status

Status is recorded on two separate axes. **Communication:** *Drafted* = question written in the questionnaire, not yet sent to the BO · *Submitted* = shared with the BO (2026-12-14), awaiting a reply (whether a given version is published in the repository is recorded separately in SUBMISSION_READINESS_v1) · *Sent* = delivered to the BO on a recorded date and channel · *Answered* = a reply was received. **Decision:** *Open* = no decision · *Decided* = recorded as a DEC in the decisions log · *Original* = stated in the requirements, no decision needed. Since the BO's reply of 2026-12-14 every line is **Answered / Decided**: each answer is a decision (DEC-10–DEC-69), tracked per ID in [`BO_RESPONSES.md`](BO_RESPONSES.md) and used in [`BUSINESS_ANALYSIS_v1.md`](BUSINESS_ANALYSIS_v1.md).

| BR | Original requirement (short) | Gap or uncertainty | Questions | Proposals | Research | Status (communication / decision) |
|---|---|---|---|---|---|---|
| BR-1 | Inventory assets, record data and locations, track condition | Scope beyond inventory; meaning of "track condition"; replacement | Q-01, Q-16, Q-42 | P-03 | Comparison: history | Answered / Decided |
| BR-2 | Administrator and Viewer roles | Who registers in the field; what the Viewer sees; accounts; concurrent edits | Q-05, Q-06, Q-08, Q-09a–b, Q-46 | — | — | Answered / Decided |
| BR-3 | Asset fields (number, name, category, status, location, photo, notes, date); add, edit, delete | Numbering and names; mandatory fields; language; photo rules; date meaning; statuses; deletion; duplicates found later | Q-10a–c, Q-11–Q-15, Q-17a–b, Q-18, Q-19, Q-43, Q-44, Q-45 | P-04 | Comparison: photo, status | Answered / Decided |
| BR-4 | Manage categories (poles, trees, signboards) | Category data and structure; deleting a used category | Q-20a–c, Q-21 | — | Balady/GEOSA (RESEARCH_NOTES §5) | Answered / Decided |
| BR-5 | Map: set location, show all, distinguish status, details, search and filter, nearby assets to avoid duplicates | Coverage area; location method and tolerance; nearby-asset rules; base map and providers; coordinate standards; search fields | Q-02a–b, Q-22, Q-23, Q-24a–g, Q-25a–b, Q-26, Q-27a–b, Q-28 | P-01, P-02 | Comparison: duplicates, GPS; EPSG:9333 | Answered / Decided |
| BR-6 | Dashboard: total, by category, by status | Interactivity; combined view; export | Q-29a–b, Q-30, Q-47 | P-06, P-07 | — | Answered / Decided |
| BR-7 | Responsive web app, Arabic/English, desktop and mobile, Saudi Arabia, 50 users, 10,000 assets, simple UX, data protection | Hosting; classification; accessibility; workload; speed; browsers; digits; backup; security policy; guide; design system and identity | Q-07a–b, Q-12, Q-31, Q-32a–c, Q-33a–c, Q-34, Q-35a–b, Q-36a–b, Q-37a–b, Q-48–Q-52 | — | RESEARCH_NOTES §2, §5 | Answered / Decided |
| — | Delivery (verbal guidance, not BR) | Dates; approver and channel; sample data; acceptance | Q-38a–c, Q-39a–c, Q-40, Q-41 | — | — | Answered / Decided |
| — | Existing data (not in BR) | Is there data to import? | Q-03, Q-04 | P-05 | Comparison: import | Answered / Decided |

Short glossary (terms used in the questions): **Asset** — one physical item registered with a location. **Category** — the type of asset (e.g. street-light pole). **Status** — one of the three values in BR-3. **Nearby asset** — an existing asset within the Q-24a distance of a new location. **Viewer** — the read-only user type in BR-2.

## 8. Review v1.2 — after the recordings review (2026-12-14)

Antigravity reviewed the available recording transcripts (DEC-07); Claude confirmed new guidance G13–G18 in [`VERBAL_GUIDANCE.md`](../00-assignment/VERBAL_GUIDANCE.md). Effect on the questionnaire:

| Guidance | Gap it showed | Change in v1.2 |
|---|---|---|
| G14: give each option's advantages and disadvantages | Options had a reasoned recommendation but no per-option pros and cons | Pros and cons on all 70 options (63 listed, including the 3 of Q-52; 7 inline under Q-24b, Q-24c, Q-29a), in both copies. Only "Other" in Q-05 has none |
| G13: the manager acts as the client for this assignment | Q-39a asked "who is authorized?" as if unknown | Q-39a now asks to confirm, or to name another approver |
| G15: design built on a design system; screens shown before code | No question on required identity or design system | New **Q-52** (BR-7 "simple, easy UX") |

Question count: v1.2 went from 51 to 52 (new Q-52); no existing question was renumbered. The guidance asks us not to send bare questions but researched options with a recommendation, which the questionnaire already does; "Decisions needed first" keeps the 🔴 questions in front.
