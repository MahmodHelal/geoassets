# GeoAssets — Business Analysis v1.0 (approved by the Business Owner, 2026-12-15)

> **Status:** v1.0, written 2026-12-14; **approved by the Business Owner (BO) in writing on 2026-12-15 (DEC-72)**, with the answers to Q-53 and Q-54 recorded as DEC-70 and DEC-71. This is the Approved Business. A change to business scope needs a new BO approval (DEC-72).
> **Updated 2026-12-16 without reopening the phase:** category-name length (DEC-87) and ة / ه in search (DEC-81), both approved by the BO with Engineering Planning.
> **Marking:** text marked **Proposed** was our suggestion inside an approved rule; it is approved with this document (DEC-72).
> **Sources (the only ones allowed):** the official requirements ([`BUSINESS_REQUIREMENTS.md`](../00-assignment/BUSINESS_REQUIREMENTS.md), BR-1–BR-7; the Arabic original is authoritative) and the BO's written decisions of 2026-12-14 ([`decisions-log.md`](../decisions-log.md), DEC-10–DEC-69; per question in [`BO_RESPONSES.md`](BO_RESPONSES.md)). Every rule below cites at least one of them. Anything else is marked **Proposed** or listed as a follow-up question.
> **Formal Arabic copy for the BO:** [`client-copy-ar/BUSINESS_ANALYSIS_v1_AR.md`](client-copy-ar/BUSINESS_ANALYSIS_v1_AR.md). The English file is the source.
> **IDs:** `F-xx` feature · `AC-xx.n` acceptance criterion · `BRL-xx` business rule · `NFR-xx` non-functional requirement · `BF-xx` business flow · `DEC-xx` BO decision. Later phases add `D-xx` (screens), `T-xx` (tasks), `TC-xx` (test cases), `B-xx` (bugs), all linked back to `F-xx`.

## Contents
1. [Scope](#1-scope) · 2. [Users and permissions](#2-users-and-permissions) · 3. [Glossary](#3-glossary) · 4. [Data](#4-data) · 5. [Business rules](#5-business-rules) · 6. [Feature inventory](#6-feature-inventory) · 7. [Features and acceptance criteria](#7-features-and-acceptance-criteria) · 8. [Business flows](#8-business-flows) · 9. [Non-functional requirements](#9-non-functional-requirements) · 10. [Decided later, by phase](#10-decided-later-by-phase) · 11. [Future roadmap](#11-future-roadmap) · 12. [Follow-up questions](#12-follow-up-questions) · 13. [Traceability](#13-traceability) · 14. [Guidance for AI agents and testers](#14-guidance-for-ai-agents-and-testers) · 15. [Approval](#15-approval)

---

## 1. Scope

**Purpose (BR-1, DEC-10):** a simple web system to inventory an organization's field assets: record each asset's data, its location on a map, and its current condition.

**In scope (version 1):**
- Sign-in, and accounts managed by Administrators (DEC-15, DEC-18).
- Asset categories (BR-4, DEC-29, DEC-30).
- Registering, editing and soft-deleting assets, with location set on a map inside Saudi Arabia (BR-3, BR-5, DEC-11, DEC-26, DEC-27).
- Nearby-asset warning, showing the nearby assets' data (BR-5, DEC-33, DEC-62).
- Map, list, search and filters, and the asset details (BR-5, DEC-36, DEC-37, DEC-55).
- Dashboard with three indicators (BR-6, DEC-56).
- Arabic and English, right-to-left and left-to-right; desktop and mobile browsers (BR-7, DEC-40, DEC-41).
- Optional enhancements, if time allows: using the device location (GPS) and the camera (DEC-31, DEC-22, DEC-63).

**Out of scope for version 1** (kept in the [future roadmap](#11-future-roadmap)): maintenance and work orders; extra roles; import; integrations; history of changes, statuses or locations; restoring deleted assets; export and printed reports; dashboard drill-down; bulk update; replacement and merge workflows; offline mode; configurable nearby distance; area-based permissions; Hijri dates; production hosting.

**Delivery (DEC-44):** an application that runs and can be tested locally, with documented run instructions.

## 2. Users and permissions

Two roles only (BR-2, DEC-14). Nobody can see any system data without signing in (DEC-46).

| Action | Administrator | Viewer | Not signed in | Source |
|---|---|---|---|---|
| Sign in / sign out | ✅ | ✅ | Sign in only | DEC-46 |
| View assets: data, photo, notes, map, list | ✅ | ✅ (all areas) | ❌ | BR-2, DEC-17 |
| Search and filter | ✅ | ✅ | ❌ | BR-2, DEC-17 |
| View the dashboard | ✅ | ✅ | ❌ | BR-2, BR-6, DEC-17 |
| Register, edit, delete assets | ✅ | ❌ | ❌ | BR-3, DEC-14 |
| Add, edit, delete categories | ✅ | ❌ | ❌ | BR-2, BR-4, DEC-17 |
| Create and edit accounts, change role, activate/deactivate, reset another user's password | ✅ (not for their own role or own deactivation) | ❌ | ❌ | DEC-15, DEC-18 |
| Change language | ✅ | ✅ | ✅ | DEC-40 |
| Export data | ❌ (not in version 1) | ❌ | ❌ | DEC-17, DEC-39 |

## 3. Glossary

| Term | Meaning |
|---|---|
| Asset | A physical field item recorded as one point on the map, such as a street-light pole, a tree or a signboard (BR-3, BR-4, DEC-28). |
| Active asset | An asset that has not been deleted. Only active assets appear anywhere in the system (DEC-26). |
| Deleted asset | An asset removed by soft delete: kept in storage, hidden everywhere, not restorable in version 1 (DEC-26). |
| Status | One of three fixed values: **Good condition**, **Needs maintenance**, **Out of service** (BR-3, DEC-24). |
| Category | A one-level classification with an Arabic and an English name (BR-4, DEC-29). |
| Nearby asset | Another active asset of the same category within 10 m or less (DEC-33). |
| Kingdom boundary | The boundary of Saudi Arabia from the source chosen in Engineering Planning, applied with no extra tolerance and no extra exclusion for coastal or offshore assets (DEC-11). |

## 4. Data

### 4.1 Asset (BR-3)

| Field | Required | Rules | Source |
|---|---|---|---|
| Asset number | Generated | Generated by the system when the asset is saved; unique; never changes, even if the category changes. No format is imposed (the format is set in Engineering Planning). Deleted assets keep their numbers, so a number is never given to another asset (follows from DEC-19 and DEC-26) | DEC-19 |
| Asset name | Yes | Free text in any language; at most 100 characters; names may repeat | DEC-19, DEC-20, DEC-21 |
| Category | Yes | One existing category | BR-3, DEC-20 |
| Status | Yes | One of the three statuses, chosen by the Administrator when registering; can be changed when editing | BR-3, DEC-20, DEC-24 |
| Location | Yes | One point, set on the map, inside the Kingdom boundary | BR-5, DEC-11, DEC-28, DEC-31 |
| Photo | No | At most one; JPG or PNG; at most 5 MB; uploaded from a file (camera optional); need not be taken at the asset | DEC-20, DEC-22 |
| Notes | No | Free text in any language; at most 1,000 characters | DEC-20, DEC-21 |
| Registration date | Generated | Set by the system when the asset is registered; never edited; Gregorian, shown as DD/MM/YYYY, Riyadh time | DEC-20, DEC-23 |

There is no other asset field in version 1 (DEC-29: no category-specific fields; DEC-25: no history; DEC-53: no reason field).

### 4.2 Category (BR-4)

| Field | Required | Rules | Source |
|---|---|---|---|
| Arabic name | Yes | Unique among Arabic category names; at most 100 characters | DEC-21, DEC-29, DEC-87 |
| English name | Yes | Unique among English category names; at most 100 characters | DEC-21, DEC-29, DEC-87 |

One level only; no sub-categories, no category-specific fields. An icon is a possible design enhancement, not a business field (DEC-29).

### 4.3 User account

| Field | Required | Rules | Source |
|---|---|---|---|
| Role | Yes | Administrator or Viewer | DEC-14 |
| Active | Yes | Active or deactivated; a deactivated user cannot sign in | DEC-18 |
| Username | Yes | Sign-in name set by the Administrator at creation; 3–30 characters of English letters, digits, dot (.), hyphen (-) and underscore (_); unique ignoring letter case; sign-in ignores letter case; changing it later is not required | DEC-70 |
| Full Name | Yes | Free text in any language, up to 100 characters | DEC-70 |
| Password | Yes | Case-sensitive; reset by an Administrator; no self-service change and no forced change at first sign-in | DEC-18, DEC-70 |

No e-mail address is stored (DEC-70).

Accounts are never deleted (DEC-18). Password, session and failed-sign-in policies are proposed in Engineering Planning (DEC-16).

## 5. Business rules

| ID | Rule | Source |
|---|---|---|
| BRL-01 | Every page and every piece of system data requires sign-in. Each action is allowed only to the roles in §2, and the system enforces this for every request, not only by hiding buttons. | BR-7, DEC-17, DEC-46 |
| BRL-02 | Only an Administrator registers, edits or deletes assets, manages categories, and manages accounts. | BR-2, BR-3, DEC-14, DEC-15 |
| BRL-03 | An Administrator cannot deactivate their own account or change their own role. | DEC-18 |
| BRL-04 | There is always at least one active Administrator: any change that would leave none (deactivating or changing the role of the last active Administrator) is refused. | DEC-18 |
| BRL-05 | Accounts are never deleted. | DEC-18 |
| BRL-06 | The asset number is generated, unique and never changes. | DEC-19 |
| BRL-07 | Asset name, category, status and location are mandatory; photo and notes are optional; name ≤ 100 characters, notes ≤ 1,000 characters. | DEC-20 |
| BRL-08 | Photo: at most one per asset, JPG or PNG, at most 5 MB. | DEC-22 |
| BRL-09 | The registration date is set by the system at registration (Riyadh time) and is never edited. | DEC-23 |
| BRL-10 | Status is one of the three fixed values; there is no status management. | BR-3, DEC-24 |
| BRL-11 | An asset location must be inside the Kingdom boundary. A location outside it cannot be saved, on registration or on any later location change. No extra tolerance or exclusion for coastal or offshore assets. | DEC-11, DEC-27 |
| BRL-12 | **Nearby-asset check.** When an asset is registered, and whenever an asset's location or category changes, the system looks for other **active** assets of the **same category** within **10 m or less** of the location (distance in metres). The asset being edited is never counted. If any are found, the system shows a warning with their data; the Administrator can go back and change the input, or continue saving. No reason is recorded. | BR-5, DEC-27, DEC-33, DEC-62 |
| BRL-13 | Distances and spatial checks are calculated correctly in metres. Coordinates are exchanged in WGS84. | DEC-35 |
| BRL-14 | Deleting an asset is a soft delete: the asset disappears from search, lists, map, dashboard and the nearby-asset check. It cannot be restored in version 1. | DEC-26, DEC-65 |
| BRL-15 | Category names are required in Arabic and English, each unique within its own language and at most 100 characters. | DEC-21, DEC-29, DEC-87 |
| BRL-16 | A category linked to any asset, including deleted assets, cannot be deleted. A category with no assets can be deleted. | DEC-30 |
| BRL-17 | Search and filters give the same result set in the list and on the map. | DEC-55 |
| BRL-18 | The dashboard counts active assets only: total, by category, and by status. | BR-6, DEC-26, DEC-56 |
| BRL-19 | Previous values are not kept: no history of status, location or other changes. Technical and security logs are kept for operation and protection. | DEC-25, DEC-27, DEC-46 |
| BRL-20 | A save that is retried after a connection failure never creates a duplicate asset, and the user's input is not lost unnecessarily. | DEC-41 |
| BRL-21 | Concurrent edits to the same asset must never overwrite each other silently. (The method is recommended in Engineering Planning.) | DEC-18 |
| BRL-22 | No paid service is used without the BO's prior approval, and asset data is not sent to external services without need. | DEC-34 |
| BRL-23 | Usernames are 3–30 characters (English letters, digits, `.`, `-`, `_`), unique ignoring letter case, and matched ignoring letter case at sign-in; passwords are case-sensitive. A deactivation or role change takes effect at the user's next protected request. | DEC-70 |
| BRL-24 | Search uses contains matching on asset name and number. Arabic search ignores diacritics and tatweel and treats alef variants (أ إ آ ا) and yaa / alef maqsura (ي ى) as equal, and taa marbuta / haa (ة ه) at the end of a word as equal; it changes neither stored data nor uniqueness rules. The date range includes both its days in Riyadh time, accepts one bound alone, and refuses an invalid range with a clear message. | DEC-71, DEC-81 |

## 6. Feature inventory

Priority: **Must** = required for acceptance · **Could** = optional enhancement approved by the BO (DEC-22, DEC-31, DEC-63).

| ID | Feature | Priority | Roles | Rules | Source |
|---|---|---|---|---|---|
| F-01 | Sign in and sign out | Must | All | BRL-01 | BR-7, DEC-16, DEC-46 |
| F-02 | Manage user accounts | Must | Administrator | BRL-02–05 | DEC-15, DEC-18 |
| F-03 | Manage categories | Must | Administrator | BRL-15, BRL-16 | BR-4, DEC-29, DEC-30 |
| F-04 | Register an asset | Must | Administrator | BRL-06–13, BRL-20 | BR-3, BR-5, DEC-19–24, DEC-28, DEC-31 |
| F-05 | Nearby-asset warning | Must | Administrator | BRL-12, BRL-13 | BR-5, DEC-33, DEC-62 |
| F-06 | Edit an asset | Must | Administrator | BRL-07–13, BRL-21 | BR-3, DEC-18, DEC-27, DEC-53 |
| F-07 | Delete an asset | Must | Administrator | BRL-14 | BR-3, DEC-26, DEC-54, DEC-65 |
| F-08 | Asset map | Must | All signed in | BRL-14, BRL-17 | BR-5, DEC-37 |
| F-09 | Asset list | Must | All signed in | BRL-14, BRL-17 | DEC-55 |
| F-10 | Search and filters | Must | All signed in | BRL-17 | BR-5, DEC-36, DEC-55 |
| F-11 | Asset details | Must | All signed in | — | BR-5, DEC-17 |
| F-12 | Dashboard | Must | All signed in | BRL-18 | BR-6, DEC-17, DEC-56 |
| F-13 | Language and direction | Must | All | — | BR-7, DEC-40, DEC-57 |
| F-14 | Use the device location (GPS) | Could | Administrator | BRL-11, BRL-12 | DEC-31, DEC-32, DEC-63 |
| F-15 | Take the photo with the camera | Could | Administrator | BRL-08 | DEC-22 |

## 7. Features and acceptance criteria

Acceptance criteria use Given / When / Then. "Admin" means a signed-in, active Administrator; "Viewer" a signed-in, active Viewer.

### F-01 Sign in and sign out
Source: BR-7, DEC-16, DEC-46
As any user, I want to sign in with my account so that only authorized people can see the organization's assets.
- **AC-01.1** Given a user who is not signed in, When they open any page or request any data, Then they are sent to sign-in and no asset, category, account or dashboard data is returned.
- **AC-01.2** Given an active account, When the user signs in with correct credentials, Then they reach the system with the permissions of their role.
- **AC-01.3** Given a deactivated account, When the user tries to sign in, Then sign-in is refused (DEC-18).
- **AC-01.4** Given wrong credentials, When the user tries to sign in, Then sign-in is refused and the attempt is written to the security log (DEC-46). **Proposed:** the message does not say which part was wrong.
- **AC-01.5** Given a signed-in user, When they sign out, Then their session ends and the protected pages require sign-in again.
- **AC-01.6** Given an account with username "Ali.Saleh", When the user signs in as "ali.saleh" with the correct password, Then sign-in succeeds; When the password differs only in letter case, Then sign-in is refused (DEC-70).
- Password, session timeout and failed-attempt values: set in Engineering Planning (DEC-16).

### F-02 Manage user accounts
Source: DEC-15, DEC-18
As an Administrator, I want to create and manage accounts so that the right people have the right access.
- **AC-02.1** Given an Admin, When they create an account with a role (Administrator or Viewer), Then the account can sign in with that role. There is no self-registration.
- **AC-02.2** Given an Admin, When they edit another user's account data or role, or activate or deactivate it, Then the change is saved; a deactivation or role change takes effect at that user's next protected request (DEC-70; the mechanism is set in Engineering Planning).
- **AC-02.3** Given an Admin, When they reset another user's password, Then the old password stops working.
- **AC-02.4** Given an Admin, When they try to deactivate their own account or change their own role, Then the action is refused.
- **AC-02.5** Given exactly one active Administrator, When anyone tries to deactivate that account or change its role to Viewer, Then the action is refused and the reason is shown.
- **AC-02.6** Given any account, Then there is no action that deletes it.
- **AC-02.7** Given a Viewer, When they try any account action, Then it is refused.
- **AC-02.8** Account changes are written to the security log (DEC-46).
- **AC-02.9** Given an Admin creating an account, When the username has fewer than 3 or more than 30 characters, contains a character other than English letters, digits, `.`, `-`, `_`, or differs from an existing username only in letter case, Then the account is not saved and the reason is shown; a Full Name over 100 characters is refused the same way (DEC-70).

### F-03 Manage categories
Source: BR-4, DEC-21, DEC-29, DEC-30
As an Administrator, I want to manage categories so that assets are classified consistently.
- **AC-03.1** Given an Admin, When they add a category with an Arabic and an English name, Then it can be chosen for assets and appears in filters and the dashboard in the current interface language.
- **AC-03.2** Given an Admin, When either name is missing, Then the category is not saved.
- **AC-03.3** Given an existing category, When an Admin adds or renames a category so that its Arabic name equals another category's Arabic name (or its English name equals another's English name), Then it is not saved and the duplicate name is identified.
- **AC-03.4** Given a category linked to at least one asset, active or deleted, When an Admin tries to delete it, Then deletion is refused and the reason is shown.
- **AC-03.5** Given a category with no assets, When an Admin deletes it, Then it no longer appears anywhere.
- **AC-03.6** Given an Admin edits a category name, Then every asset in that category shows the new name. Asset numbers do not change.
- **AC-03.7** Given a Viewer, When they try to add, edit or delete a category, Then it is refused.

### F-04 Register an asset
Source: BR-3, BR-5, DEC-11, DEC-19–24, DEC-28, DEC-31, DEC-41
As an Administrator, I want to register an asset with its location on the map so that it is part of the inventory.
- **AC-04.1** Given an Admin on desktop or mobile, When they enter a name, choose a category and a status, and set a location by choosing a point on the map, Then the asset is saved with a new unique asset number and the registration date, and it appears on the map, in the list and in the dashboard.
- **AC-04.2** Given a missing name, category, status or location, When the Admin saves, Then the asset is not saved and each missing field is identified.
- **AC-04.3** Given a name longer than 100 characters or notes longer than 1,000 characters, Then the asset is not saved and the limit is shown.
- **AC-04.4** Given a photo that is not JPG or PNG, or larger than 5 MB, Then it is rejected with the reason. A JPG or PNG of 5 MB or less is accepted. Saving without a photo is allowed.
- **AC-04.5** Given a location outside the Kingdom boundary, When the Admin tries to save, Then the asset is not saved and the reason is shown (BRL-11).
- **AC-04.6** Given another active asset of the same category within 10 m or less, When the Admin saves, Then the nearby-asset warning appears (F-05) before the asset is saved.
- **AC-04.7** Given the save request is sent again after a connection failure, Then at most one asset is created, and the entered data is not lost unnecessarily (BRL-20).
- **AC-04.8** The asset number and the registration date cannot be entered or changed by the user.
- **AC-04.9** Asset name and notes accept Arabic, English or mixed text.

### F-05 Nearby-asset warning
Source: BR-5, DEC-33, DEC-62
As an Administrator, I want to be warned about nearby assets of the same category so that I do not register the same asset twice.
- **AC-05.1** Given an active asset A of category X at point P, When an Admin registers a new asset of category X at 10 m or less from P, Then a warning lists A with enough data to decide (**Proposed:** at least its number, name and status; the exact fields and layout are set in Product Design).
- **AC-05.2** Same situation at more than 10 m from P: no warning.
- **AC-05.3** Same distance but a different category: no warning.
- **AC-05.4** Asset A is deleted: no warning.
- **AC-05.5** Given the warning, When the Admin chooses to continue, Then the asset is saved and no reason is requested. When the Admin chooses to go back, Then nothing is saved and the input is kept for correction.
- **AC-05.6** Given an Admin edits an asset's location or category, Then the same check runs, and the asset being edited is never listed as its own neighbour.
- **AC-05.7** Given an Admin edits only other fields (name, status, notes, photo), Then the check does not run.
- **AC-05.8** Distances are measured correctly in metres anywhere in the Kingdom (BRL-13).

### F-06 Edit an asset
Source: BR-3, DEC-18, DEC-19, DEC-27, DEC-53
As an Administrator, I want to edit an asset so that its data stays correct, including its condition.
- **AC-06.1** Given an Admin, When they change the name, category, status, location, photo (replace or remove) or notes and save, Then the new values are shown everywhere.
- **AC-06.2** The same rules as registration apply (BRL-07, BRL-08, BRL-11), and the nearby-asset check runs when location or category changes (F-05).
- **AC-06.3** The asset number and the registration date stay unchanged, even when the category changes (DEC-19, DEC-23).
- **AC-06.4** No previous value is kept or shown (no history). There is no separate reason field for a status change; the Admin may use the notes (DEC-25, DEC-53).
- **AC-06.5** Given two edits of the same asset based on the same version, When both are saved, Then the second does not silently overwrite the first (BRL-21; the exact behaviour is set in Engineering Planning).
- **AC-06.6** Given a Viewer, When they try to edit an asset, Then it is refused.

### F-07 Delete an asset
Source: BR-3, DEC-26, DEC-51, DEC-54, DEC-65
As an Administrator, I want to delete an asset, for example a duplicate or a removed asset, so that it no longer appears in the inventory.
- **AC-07.1** Given an Admin, When they delete an asset (**Proposed:** after a confirmation step), Then the asset no longer appears in search, the list, the map, the dashboard or the nearby-asset check.
- **AC-07.2** A deleted asset cannot be viewed or restored in version 1, and its number is never reused.
- **AC-07.3** Its category still counts as "in use" (BRL-16).
- **AC-07.4** Given a Viewer, When they try to delete an asset, Then it is refused.
- Replacing an asset = register the new asset (new number) and change the old one's status or delete it; there is no separate replacement or merge workflow (DEC-51, DEC-54).

### F-08 Asset map
Source: BR-5, DEC-34, DEC-35, DEC-37
As a signed-in user, I want to see all assets on a map so that I understand where they are and what condition they are in.
- **AC-08.1** Given active assets, When a user opens the map, Then every active asset that matches the current search and filters is shown at its location.
- **AC-08.2** Each status is clearly distinguishable, and not by color alone (also DEC-45).
- **AC-08.3** When a user selects an asset on the map, Then its details are shown (F-11).
- **AC-08.4** With 10,000 active assets, the map remains usable and meets NFR-01 (clustering, symbols or shapes are design and engineering choices).

### F-09 Asset list
Source: DEC-55
As a signed-in user, I want a list of assets so that I can find and read them quickly, also on small screens.
- **AC-09.1** The list shows the active assets that match the current search and filters: the same set as the map (BRL-17).
- **AC-09.2** Selecting an asset in the list shows its details (F-11).
- Whether the list is beside the map or on its own screen is decided in Product Design.

### F-10 Search and filters
Source: BR-5, DEC-36, DEC-55, DEC-57
As a signed-in user, I want to search and filter assets so that I find what I need.
- **AC-10.1** Search by asset name or asset number, with contains matching: typing "105" also finds asset number "1050" (DEC-71).
- **AC-10.2** Filter by category, by status, and by a registration-date range; filters can be combined.
- **AC-10.3** Arabic search ignores diacritics and tatweel and treats أ / إ / آ / ا as equal and ي / ى as equal; for example "احمد" finds "أحمد" and "مبنى" finds "مبني" (DEC-71). ة and ه at the end of a word are equal: "حديقه" finds "حديقة" (DEC-81). Stored data and uniqueness rules do not change.
- **AC-10.4** The same search and filters give the same assets in the list and on the map.
- **AC-10.5** Deleted assets never appear.
- **AC-10.6** Digits are entered and shown as Western digits (123) in both languages.
- **AC-10.7** The registration-date range includes its start and end days in Riyadh time; a start date alone or an end date alone is accepted; a start date after the end date is refused with a clear message (DEC-71).

### F-11 Asset details
Source: BR-5, DEC-17, DEC-23
As a signed-in user, I want to see an asset's full data when I select it.
- **AC-11.1** Details show: number, name, category (in the interface language), status, location, photo (if any), notes (if any), registration date (DD/MM/YYYY).
- **AC-11.2** A Viewer sees the same data as an Administrator but no edit or delete actions.

### F-12 Dashboard
Source: BR-6, DEC-17, DEC-56
As a signed-in user, I want simple indicators so that I see the state of the inventory at a glance.
- **AC-12.1** The dashboard shows the total number of active assets, the number by category, and the number by status.
- **AC-12.2** The numbers match the active assets: registering, deleting, or changing an asset's status or category is reflected.
- **AC-12.3** Administrators and Viewers both see it, for all areas.
- Drill-down and extra indicators are future development (DEC-38, DEC-56).

### F-13 Language and direction
Source: BR-7, DEC-21, DEC-40, DEC-57
As any user, I want to use the system in Arabic or English.
- **AC-13.1** The interface opens in Arabic, right-to-left, by default.
- **AC-13.2** The user can switch to English (left-to-right) and back; the choice is kept on that device.
- **AC-13.3** Category names are shown in the interface language; asset names and notes are shown as entered.
- **AC-13.4** Dates are shown as DD/MM/YYYY (DEC-23); digits are Western in both languages (DEC-57).

### F-14 Use the device location (Could)
Source: DEC-31, DEC-32, DEC-63
- **AC-14.1** When an Admin asks to use the device location, Then the map point is set from it, and the Admin can move it before saving.
- **AC-14.2** If shown, the location accuracy is information or a warning only; it never blocks saving (DEC-32).
- **AC-14.3** Location permission denied or unavailable: the Admin can still set the point on the map.
- **AC-14.4** BRL-11 and BRL-12 apply as usual.

### F-15 Take the photo with the camera (Could)
Source: DEC-22
- **AC-15.1** On a device with a camera, the Admin can take the photo directly; BRL-08 applies. Uploading from a file always remains available.

## 8. Business flows

### BF-01 Register an asset (F-04, F-05)
```mermaid
flowchart TD
  A[Admin opens Register asset] --> B[Enter name, category, status; optional photo and notes]
  B --> C[Set point on the map<br/>optional: use device location F-14]
  C --> D{All mandatory fields valid?}
  D -- No --> B
  D -- Yes --> E{Inside the Kingdom boundary?}
  E -- No --> C
  E -- Yes --> F{Active same-category asset within 10 m?}
  F -- No --> G[Save: number and date generated]
  F -- Yes --> H[Warning with nearby assets' data]
  H -- Continue --> G
  H -- Go back --> C
  G --> I[Asset appears on map, list and dashboard]
```

### BF-02 Edit an asset (F-06, F-05)
```mermaid
flowchart TD
  A[Admin opens an asset and edits it] --> B{Location or category changed?}
  B -- No --> V{Fields valid?}
  B -- Yes --> E{Location inside the Kingdom?}
  E -- No --> A
  E -- Yes --> F{Other active same-category asset within 10 m?<br/>excluding this asset}
  F -- Yes --> H[Warning] -- Continue --> V
  H -- Go back --> A
  F -- No --> V
  V -- No --> A
  V -- Yes --> S{Changed by someone else meanwhile?}
  S -- Yes --> C[Not silently overwritten:<br/>handling set in Engineering Planning]
  S -- No --> G[Saved: number and date unchanged; no history kept]
```

### BF-03 Delete an asset (F-07)
Admin selects an asset → Delete → (Proposed: confirms) → the asset is soft-deleted → it disappears from search, list, map, dashboard and nearby checks; its category stays "in use".

### BF-04 Delete a category (F-03)
Admin selects a category → Delete → if any asset (active or deleted) uses it: refused with the reason → otherwise deleted.

### BF-05 Manage an account (F-02)
```mermaid
flowchart TD
  A[Admin edits an account] --> B{Own account: deactivate or role change?}
  B -- Yes --> X[Refused]
  B -- No --> C{Would no active Administrator remain?}
  C -- Yes --> X
  C -- No --> D[Saved and written to the security log]
```

### BF-06 Find an asset (F-08–F-11)
User signs in → enters search text and/or filters → the list and the map show the same matching active assets → selects one → sees its details → (Admin only) edits or deletes it.

## 9. Non-functional requirements

| ID | Area | Requirement | Measured by | Source |
|---|---|---|---|---|
| NFR-01 | Performance | Pages load within 3 s; search and filters respond within 2 s, with the initial volume (10,000 assets, 50 accounts) under documented test conditions. | Performance tests; conditions, load and measurement method defined in Engineering Planning | DEC-42, DEC-43 |
| NFR-02 | Capacity | Initial volume 50 accounts and 10,000 assets. Not a system maximum and not 50 concurrent users. Growth is possible without unnecessary engineering complexity. | Engineering Planning load model | BR-7, DEC-42 |
| NFR-03 | Browsers | Latest stable Chrome, Edge, Safari and Firefox, on the devices suited to each. The test report lists the browsers actually run; emulation is not counted as a real browser. | Test report | DEC-58 |
| NFR-04 | Responsive | Works in mobile and desktop browsers; an Administrator can register and manage assets from a phone. No offline mode. | Tests at phone and desktop sizes on real browsers | BR-7, DEC-41 |
| NFR-05 | Language | Arabic by default and English; right-to-left and left-to-right; choice kept on the device; Western digits; Gregorian dates DD/MM/YYYY; Riyadh time. | UI tests in both languages | BR-7, DEC-23, DEC-40, DEC-57 |
| NFR-06 | Accessibility | Basics: sufficient contrast, keyboard navigation, clear field labels and error messages, never relying on color alone. No formal audit. | Checklist review | DEC-45 |
| NFR-07 | Security | Sign-in for all data; role permissions enforced for every request; data and connections protected. Password, session and failed-attempt policies proposed in Engineering Planning. | Permission tests per role (§2); security checklist | BR-7, DEC-16, DEC-46 |
| NFR-08 | Logs | Technical and security logs suited to operation and protection (for example sign-ins, failed attempts, account changes). No business audit history. | Log review | DEC-25, DEC-46 |
| NFR-09 | Reliability | Failed connections and saves are handled without unnecessary loss of input and without duplicates on retry; concurrent edits are never lost silently. | Fault-injection and concurrency tests | DEC-18, DEC-41 |
| NFR-10 | Spatial correctness | WGS84 for exchange; distances and spatial checks correct in metres; storage and calculation method decided in Engineering Planning. | Spatial tests against independently calculated distances | DEC-35 |
| NFR-11 | External services | No paid service without the BO's approval; avoid sending asset data to external services without need; the Esri Hybrid basemap is acceptable. | Engineering Planning review | DEC-34 |
| NFR-12 | Delivery | Runs locally with documented instructions; synthetic test data covering normal, exceptional and performance volumes; a short user guide if useful. | Clean run from the instructions | DEC-44, DEC-49, DEC-60 |
| NFR-13 | Backup | A suitable backup, restore and retention approach is proposed; no RPO, RTO or retention values are imposed. | Engineering Planning | DEC-59 |
| NFR-14 | Usability | Simple and easy; a design system and an interactive prototype are reviewed visually by the BO. | Prototype review | BR-7, DEC-61 |

## 10. Decided later, by phase

**Product Design (Phase 02, DEC-61):** design system (a proven one may be used, with the reasons); list beside the map or separate (DEC-55); how statuses are shown besides color, and clustering (DEC-37); category icons (DEC-29); which nearby-asset data the warning shows (DEC-62); layout of accuracy information (DEC-32). An interactive prototype is reviewed visually; Engineering Planning may start in parallel (DEC-48).

**Engineering Planning (Phase 03):** technology, architecture and map library; basemap source (DEC-34); Kingdom boundary source (DEC-11); coordinate storage and distance method (DEC-35); asset number format (DEC-19); concurrency handling (DEC-18); password, session and lockout policies (DEC-16); performance test conditions and method (DEC-42, DEC-43); backup approach (DEC-59); how the first Administrator account is created, credential handling and secure recovery (DEC-70); how deactivation and role changes take effect at the next protected request (DEC-70); whether ة / ه are treated as equal in search, with examples (DEC-71); specifications at project, feature and task level (DEC-74); the realistic plan and estimates (DEC-47). **Implementation starts only after the BO explicitly approves Engineering Planning and the Technical Specifications (DEC-48).**

## 11. Future roadmap

Kept for later versions at the BO's request (DEC-62–DEC-68 and the answers cited):

| Item | Source |
|---|---|
| Maintenance management and work orders | DEC-10 |
| Field-surveyor or data-entry role; area-based permissions | DEC-14, DEC-33 |
| Import from Excel/CSV (P-05) | DEC-12, DEC-66 |
| External integrations (Active Directory, Nafath, others) | DEC-13, DEC-15 |
| Change history: status, location, full (P-03) | DEC-25, DEC-27, DEC-64 |
| Restore deleted assets; manage deleted assets (P-04 part) | DEC-26, DEC-65 |
| Configurable nearby distance | DEC-33 |
| Dashboard drill-down; link indicators to the map (P-06); extra indicators | DEC-38, DEC-56, DEC-67 |
| Export of search results, Excel/CSV, printed reports (P-07) | DEC-17, DEC-39, DEC-68 |
| Bulk update | DEC-52 |
| Replacement and merge workflows | DEC-51, DEC-54 |
| Offline mode | DEC-41 |
| Hijri dates | DEC-23 |
| Production hosting recommendations | DEC-44 |

## 12. Follow-up questions

**Answered on 2026-12-15:** Q-53 → option A (DEC-70); Q-54 → option A (DEC-71). The rules are in §4.3, BRL-23, BRL-24, AC-01.6, AC-02.9, AC-10.1, AC-10.3 and AC-10.7. The questions are kept below as asked.

### Q-53 User account data
DEC-15 and DEC-18 define who manages accounts, but not what an account holds or what the user types to sign in.
- A) A **username** chosen by the Administrator, plus the user's full name. No e-mail is needed, because passwords are reset by an Administrator (DEC-18).
- B) The user's **e-mail address** as the sign-in name, plus the full name. Familiar for users, but it stores personal e-mail addresses with no feature that uses them yet.

**Our recommendation:** (A). It stores the least personal data and fits the approved account management; e-mail can be added if a future feature needs it.

### Q-54 Search matching
DEC-36 requires search by name or number, but not how the typed text is matched.
- A) **Contains** for both name and number (typing "105" also finds asset number "1050").
- B) **Exact** match for the number, **contains** for the name.

**Our recommendation:** (A). In the field a person often knows only part of a number; the extra results can be narrowed with the category, status and date filters.

**Proposed (no separate question):** the registration-date range filter includes both its start day and its end day.

## 13. Traceability

| BR | Features | Rules | NFRs | Decisions |
|---|---|---|---|---|
| BR-1 Overview | All | — | NFR-14 | DEC-10, DEC-25 |
| BR-2 Users | F-01, F-02, F-11 | BRL-01–05, BRL-23 | NFR-07 | DEC-14, DEC-15, DEC-17, DEC-18, DEC-70 |
| BR-3 Assets | F-04, F-06, F-07, F-11, F-15 | BRL-06–10, BRL-14, BRL-19–21 | NFR-09 | DEC-19–28, DEC-51–54 |
| BR-4 Categories | F-03 | BRL-15, BRL-16 | — | DEC-21, DEC-29, DEC-30 |
| BR-5 Map | F-04, F-05, F-08–F-11, F-14 | BRL-11–13, BRL-17, BRL-24 | NFR-01, NFR-10 | DEC-11, DEC-31–37, DEC-55, DEC-62, DEC-71 |
| BR-6 Dashboard | F-12 | BRL-18 | NFR-01 | DEC-38, DEC-56 |
| BR-7 General | F-01, F-13 | BRL-01, BRL-22 | NFR-01–13 | DEC-40–46, DEC-57–61 |
| Delivery | — | — | NFR-12 | DEC-44, DEC-47–50, DEC-60 |

In later phases each `F-xx` gets its screens (`D-xx`), tasks (`T-xx`), test cases (`TC-xx`) and bugs (`B-xx`), and the release notes list the `F-xx` delivered (DEC-50).

## 14. Guidance for AI agents and testers

- **Source of truth:** this document, once approved, plus the DECs it cites. Do not add a field, role, screen action or rule that is not here; raise a question instead. Do not reintroduce anything from the future roadmap.
- **Technology is open** until Engineering Planning: do not assume a map library, database, framework or basemap provider here.
- **Boundaries to test** (derived from the rules above):

| Rule | Test values |
|---|---|
| Name ≤ 100 (BRL-07) | 100 accepted, 101 refused; Arabic, English, mixed |
| Notes ≤ 1,000 (BRL-07) | 1,000 accepted, 1,001 refused |
| Photo (BRL-08) | JPG and PNG of exactly 5 MB accepted; 5 MB + 1 byte refused; other types refused; no photo accepted |
| Nearby 10 m (BRL-12) | just under 10 m, exactly 10 m: warning; just over 10 m: none; same distance, other category: none; deleted neighbour: none; edited asset never its own neighbour; distances computed by an independent method, not by the application's own code |
| Kingdom boundary (BRL-11) | points inside, outside, and very close to the border, including the coast; registration and location edit |
| Last Administrator (BRL-04) | deactivate or demote the last active Administrator: refused |
| Self-protection (BRL-03) | own deactivation or role change: refused |
| Category in use (BRL-16) | used only by a deleted asset: deletion refused |
| Category names (BRL-15) | 100 characters in each language accepted, 101 refused; "حديقة" and "حديقه" are different names |
| Retry (BRL-20) | the same save sent twice: one asset |
| Concurrency (BRL-21) | two edits from the same version: no silent overwrite |
| Permissions (BRL-01) | every Administrator action attempted as a Viewer and without sign-in, directly against the system, not only through the interface |
| Dates (BRL-09) | registration close to midnight Riyadh time shows the Riyadh date |
| Username (BRL-23) | 2 and 31 characters refused, 3 and 30 accepted; space or Arabic letter refused; "Ali" when "ali" exists refused; sign-in with other letter case accepted; password with other letter case refused |
| Date range (BRL-24) | an asset registered on the end day (Riyadh time) is included; start only and end only accepted; start after end refused |

- **Evidence:** a test result is evidence only when it was run; browsers are reported only if they were really used (DEC-58).

## 15. Approval

| Item | Status |
|---|---|
| This document (v1.0) | **Approved** (DEC-72) |
| Follow-up questions Q-53, Q-54 | Answered: A and A (DEC-70, DEC-71) |
| Approved by | Business Owner (the manager), in writing |
| Date | 2026-12-15 |

Approval history: prepared 2026-12-14 and published at `e19a2a5`; status corrections at `d25fb80`; approved 2026-12-15 with the answers recorded in this version. Next: the Phase 01 gate is run again and Product Design starts (DEC-73); Engineering Planning may start during the visual design review (DEC-48).
