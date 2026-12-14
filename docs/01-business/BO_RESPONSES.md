# BO Response Tracker (Phase 01)

> **Purpose:** track the Business Owner's replies to the submitted questionnaire, one row per question or proposal, until the Approved Business can be written. Skill: `geo-business-consultant` (Mode 4).
> **Submitted package:** questionnaire in [`BO_QUESTIONS_v1.md`](BO_QUESTIONS_v1.md) and [`client-copy-ar/BO_QUESTIONS_v1_AR.md`](client-copy-ar/BO_QUESTIONS_v1_AR.md). The submission record (date, commit, version and its limitation) is in [`SUBMISSION_READINESS_v1.md`](SUBMISSION_READINESS_v1.md).
> **Nothing below is an answer.** Every row is *Awaiting response* until a written reply arrives. Silence is never approval.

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
| Q-01 | 🔴 | System boundaries | — | BR-1 | — | Awaiting response | | | | | | |
| Q-02 | 🟡 | Geographic coverage | a–b | BR-5 | — | Awaiting response | | | | | | |
| Q-03 | 🟡 | Existing data | — | Existing data | — | Awaiting response | | | | | | |
| Q-04 | 🟡 | Integration | — | Existing data | — | Awaiting response | | | | | | |
| Q-05 | 🔴 | Who actually registers assets? | — | BR-2 | — | Awaiting response | | | | | | |
| Q-06 | 🔴 | Account creation | — | BR-2 | — | Awaiting response | | | | | | |
| Q-07 | 🟡 | Login and security | a–b | BR-7 | — | Awaiting response | | | | | | |
| Q-08 | 🔴 | What can the Viewer see? | — | BR-2 | Q-13, Q-37 | Awaiting response | | | | | | |
| Q-09 | 🟡 | Administrators | a–b | BR-2 | Q-06 | Awaiting response | | | | | | |
| Q-10 | 🔴 | Asset number and name | a–c | BR-3 | — | Awaiting response | | | | | | |
| Q-11 | 🔴 | Mandatory fields | — | BR-3 | — | Awaiting response | | | | | | |
| Q-12 | 🟡 | Data language | — | BR-3, BR-7 | — | Awaiting response | | | | | | |
| Q-13 | 🟡 | Asset photo | — | BR-3 | — | Awaiting response | | | | | | |
| Q-14 | 🟡 | Registration date | a–b | BR-3 | — | Awaiting response | | | | | | |
| Q-15 | 🟡 | Statuses | — | BR-3 | — | Awaiting response | | | | | | |
| Q-16 | 🔴 | Condition tracking and change history | — | BR-1 | Q-18, Q-42, Q-43 | Awaiting response | | | | | | |
| Q-17 | 🔴 | Deletion | a–b | BR-3 | — | Awaiting response | | | | | | |
| Q-18 | 🟢 | Moving an asset's location | — | BR-3 | Q-16 | Awaiting response | | | | | | |
| Q-19 | 🟡 | Location geometry | — | BR-3 | Q-42, Q-52 | Awaiting response | | | | | | |
| Q-42 | 🟡 | Replacing an asset | — | BR-1 | Q-16, Q-17, Q-24 | Awaiting response | | | | | | |
| Q-43 | 🟢 | Changing the status of many assets at once | — | BR-3 | — | Awaiting response | | | | | | |
| Q-44 | 🟢 | Note when the status changes | — | BR-3 | — | Awaiting response | | | | | | |
| Q-20 | 🟡 | Category data | a–c | BR-4 | — | Awaiting response | | | | | | |
| Q-21 | 🔴 | Deleting a category that has assets | — | BR-4 | — | Awaiting response | | | | | | |
| Q-22 | 🔴 | How the location is set | — | BR-5 | Q-23 | Awaiting response | | | | | | |
| Q-23 | 🟡 | Location tolerance | — | BR-5 | Q-24 | Awaiting response | | | | | | |
| Q-24 | 🔴 | Nearby assets (duplicate prevention) | a–g | BR-5 | Q-08 | Awaiting response | | | | | | |
| Q-25 | 🟡 | Base map | a–b | BR-5 | — | Awaiting response | | | | | | |
| Q-26 | 🟡 | Coordinate standards | — | BR-5 | — | Awaiting response | | | | | | |
| Q-27 | 🟡 | Search and filtering | a–b | BR-5 | — | Awaiting response | | | | | | |
| Q-28 | 🟢 | Distinguishing assets on the map | — | BR-5 | Q-36 | Awaiting response | | | | | | |
| Q-45 | 🟡 | Duplicates found after registration | — | BR-3 | Q-17, Q-24 | Awaiting response | | | | | | |
| Q-46 | 🟢 | Asset list next to the map | — | BR-2 | — | Awaiting response | | | | | | |
| Q-29 | 🟡 | Interactive indicators | a–b | BR-6 | — | Awaiting response | | | | | | |
| Q-30 | 🟡 | Export and reports | — | BR-6 | Q-46 | Awaiting response | | | | | | |
| Q-47 | 🟢 | Dashboard: category by status | — | BR-6 | — | Awaiting response | | | | | | |
| Q-31 | 🟢 | Language | — | BR-7 | — | Awaiting response | | | | | | |
| Q-32 | 🔴 | Mobile use | a–c | BR-7 | — | Awaiting response | | | | | | |
| Q-33 | 🟡 | The 50 users | a–c | BR-7 | — | Awaiting response | | | | | | |
| Q-34 | 🟡 | Performance expectations | — | BR-7 | Q-33 | Awaiting response | | | | | | |
| Q-35 | 🔴 | Hosting | a–b | BR-7 | — | Awaiting response | | | | | | |
| Q-36 | 🟡 | Accessibility | a–b | BR-7 | — | Awaiting response | | | | | | |
| Q-37 | 🔴 | Data classification and protection | a–b | BR-7 | — | Awaiting response | | | | | | |
| Q-48 | 🟢 | Digits in the Arabic interface | — | BR-7 | — | Awaiting response | | | | | | |
| Q-52 | 🟡 | Design system and visual identity | — | BR-7 | — | Awaiting response | | | | | | |
| Q-49 | 🟡 | Supported browsers and devices | — | BR-7 | — | Awaiting response | | | | | | |
| Q-50 | 🟡 | Backup, recovery and retention | a–c | BR-7 | Q-35 | Awaiting response | | | | | | |
| Q-38 | 🔴 | Dates | a–c | Delivery | — | Awaiting response | | | | | | |
| Q-39 | 🔴 | Approval | a–c | Delivery | — | Awaiting response | | | | | | |
| Q-40 | 🟡 | Sample data | — | Delivery | — | Awaiting response | | | | | | |
| Q-41 | 🟡 | Acceptance criteria | — | Delivery | — | Awaiting response | | | | | | |
| Q-51 | 🟢 | User guide and training | — | BR-7 | — | Awaiting response | | | | | | |

## Proposals

| ID | Proposal | Related BR | Related questions | Status | Reply (Approved / Rejected / Later) | Date | Decided by | DEC / evidence |
|---|---|---|---|---|---|---|---|---|
| P-01 | Smart duplicate review | BR-5 | Q-24 | Awaiting response | | | | |
| P-02 | Capture current location (GPS) | BR-5 | Q-22, Q-23 | Awaiting response | | | | |
| P-03 | Asset change history | BR-1 | Q-16 | Awaiting response | | | | |
| P-04 | Safe deletion and restore | BR-3 | Q-17 | Awaiting response | | | | |
| P-05 | Excel/CSV import | Existing data | Q-03 | Awaiting response | | | | |
| P-06 | Link indicators to the map | BR-6 | Q-29 | Awaiting response | | | | |
| P-07 | Export search results | BR-6 | Q-30 | Awaiting response | | | | |
