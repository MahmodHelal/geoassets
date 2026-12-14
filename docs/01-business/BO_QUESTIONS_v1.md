# GeoAssets — Questions and Proposals for the Business Owner

> **Status:** Draft v1 — not sent yet. To be reviewed by the Human Owner before sending. Updated 2026-12-14 after a gap analysis ([`GAP_ANALYSIS_v1.md`](GAP_ANALYSIS_v1.md)): Q-42–Q-51 added, Q-28 and Q-33 recommendations revised.
> **Reference:** the official business requirements ([`BUSINESS_REQUIREMENTS.md`](../00-assignment/BUSINESS_REQUIREMENTS.md)), as received, unmodified.
> **Principle:** we have not assumed any answer. Every "recommendation" below is a consultant's opinion based on a study of similar systems, and it only applies once you approve it.
> **Client copy:** the formal Arabic version for sending is [`client-copy-ar/BO_QUESTIONS_v1_AR.md`](client-copy-ar/BO_QUESTIONS_v1_AR.md). This English file is the source; any change here must be mirrored there.

## How to reply

- For each question, replying with the option letter is enough (e.g. `Q-05: B`), or "agree with the recommendation", or a different opinion in your own words.
- **Priority:**
  - 🔴 = blocks analysis and design; we need it first.
  - 🟡 = important before the technical plan.
  - 🟢 = low impact; you can accept our recommendation with a short written reply (e.g. "Agree with all 🟢 recommendations").
- A **decisions table** at the end of the file can be filled in directly.

---

## A. Overall scope

**Q-01 🔴 System boundaries**
The text says "inventory field assets, record their data and locations, and track their condition".
Is this version **inventory and condition tracking only**, or is maintenance management (reports or work orders) expected later?
- A) Inventory and condition tracking only.
- B) Inventory and condition tracking, designed so maintenance can be added later.
- C) Includes maintenance from now.

**Our recommendation:** (B). Keeps the first version simple without closing the door on expansion.

**Q-02 🟡 Geographic coverage**
What area does the organization cover (a city, a municipality, or several regions)? Should registering an asset outside that area be prevented?
- A) No restriction.
- B) Warning when registering outside the boundary.
- C) Block registration outside the boundary.

**Our recommendation:** (B) if you have an approved boundary, otherwise (A).

**Q-03 🟡 Existing data**
Are assets already recorded somewhere (Excel, a GIS system, or on paper)? Roughly how many?
**Why we ask:** if so, **importing the data** with validation before saving becomes very valuable (proposal P-05). If not, we defer it.

**Q-04 🟢 Integration**
Is integration with any other platform or system required (the organization's GIS platform, or municipal systems)?
**Our recommendation:** no integration in the first version.

---

## B. Users and permissions

**Q-05 🔴 Who actually registers assets?**
The text limits adding, editing and deleting to the **System Administrator**. Is the person surveying assets in the field the System Administrator?
- A) Yes, only the System Administrator registers assets (two roles, as in the text).
- B) There are field survey staff who need add/edit permission without managing categories or users (i.e. a third role).
- C) Other.

**Why we ask:** it determines the design of the mobile registration screen and who can delete.
**Our recommendation:** (A) unless the number of field staff is large. (B) is an addition to the text and needs your explicit approval.

**Q-06 🔴 Account creation**
Who creates user accounts and assigns their roles?
- A) The System Administrator, inside the system.
- B) Self-registration followed by administrator approval.
- C) The organization's existing accounts (Active Directory).
- D) The national single sign-on (Nafath).

**Our recommendation:** (A). Integrating with Nafath requires approval through official channels and does not suit a first version.

**Q-07 🟡 Login and security**
Does the organization have a specific policy for passwords, session timeout, locking an account after failed attempts, or two-factor authentication?
**Our recommendation:** a standard policy: strong passwords, session timeout after inactivity, and a temporary lock after failed attempts. Two-factor authentication optional.

**Q-08 🔴 What can the Viewer see?**
The text gives the administrator "all data **and indicators**", and gives the Viewer "assets, search and the map" without mentioning indicators. Please specify what is allowed:

| Item | Allowed? |
|---|---|
| Dashboard | ? |
| Asset photo | ? |
| Notes | ? |
| All areas (or a specific area) | ? |
| Data export (if approved) | ? |

**Our recommendation:** the Viewer sees the indicators, photos and notes for all areas, and cannot export data. The data here is for viewing and is not personal, but the decision is yours depending on the data classification (Q-37).

**Q-09 🟢 Multiple administrators**
Is there more than one System Administrator? Does the administrator also manage user accounts (add, disable, change role)?
**Our recommendation:** yes to both.

---

## C. Asset data

**Q-10 🔴 Asset number**
- A) Entered manually (does the organization have existing numbering or tags?).
- B) Generated automatically by the system (e.g. `LGT-000123` per category).
- C) Automatic, with an optional field for an old reference number.

In all cases: must it be **unique** across the system?
**Our recommendation:** (C), unique. Prevents duplicate numbers and keeps any previous numbering.

**Q-11 🔴 Mandatory fields**
Which fields are mandatory at registration?

| Field | Mandatory? |
|---|---|
| Asset number | ? |
| Asset name | ? |
| Category | ? |
| Status | ? |
| Geographic location | ? |
| Asset photo | ? |
| Notes | ? |

**Our recommendation:** all fields mandatory except notes. We suggest making the photo mandatory because it helps detect duplicates and supports field verification, but the decision is yours.

**Q-12 🟡 Data language**
The system is bilingual. Are the **asset name and notes** written in one language, or do they need two fields (Arabic and English)? What about category names?
**Our recommendation:** asset name and notes in one field (any language); category names in Arabic and English because they appear in the interface and the indicators.

**Q-13 🟡 Asset photo**
- Count: one photo or several?
- Capture: directly from the phone camera, file upload, or both?
- Any size or format limits?
- Should photographing people or vehicle plates be avoided (privacy)?

**Our recommendation:** one photo in the first version, from the camera or a file, with a reasonable maximum size and a simple privacy notice.

**Q-14 🟡 Registration date**
- A) Date entered into the system (automatic).
- B) Date of the field survey (entered by the user).

Display: Gregorian, Hijri, or both?
**Our recommendation:** (A) automatic, displayed in Gregorian with the option to show Hijri.

**Q-15 🟢 Statuses**
Is the list of three statuses **fixed**, or can the administrator add statuses? What is the default status of a new asset?
**Our recommendation:** fixed. No default status; the user chooses.

**Q-16 🔴 Condition tracking and change history**
The text says "track their condition". Is showing the **current status** enough, or is a **history** of status changes required (who changed it and when)?
- A) Current status only.
- B) History of status changes.
- C) History of all changes to the asset.

**Our recommendation:** (C) in a simple form: who changed it, when, and what changed. Low cost and high value for accountability.

**Q-17 🔴 Deletion**
- A) Permanent deletion (with confirmation).
- B) Soft deletion (archiving) with the ability to restore.

Should deleted assets count in the indicators?
**Our recommendation:** (B), and they are not counted in the indicators.

**Q-18 🟢 Moving an asset's location**
Can an existing asset's location change (relocation or correction)? Should the previous location be kept?
**Our recommendation:** editing is allowed, and the change is kept in the change history (Q-16).

**Q-19 🟢 Location geometry**
Are all assets **points**, or are there linear or area assets (such as networks or parks)?
**Our recommendation:** points only in the first version, which is what the examples in the text suggest (poles, trees, signboards).

**Q-42 🟡 Replacing an asset**
The text lists "Out of service" as a status (BR-3) but does not say what happens when an asset is **replaced** (e.g. a pole knocked down and a new one installed in the same place).
- A) Edit the same record (new photo and status); the change history keeps the old data.
- B) Mark the old asset "Out of service" (or delete it) and register the new one as a new asset with a new number.
- C) (B), plus a "replaced by / replaces" link between the two records.

**Our recommendation:** (B). Each number stays tied to one physical asset, and the nearby-asset check (Q-24) shows the old record so the user confirms a replacement instead of creating an accidental duplicate. (C) is worth it only if you need replacement reports.

**Q-43 🟢 Changing the status of many assets at once**
After an event (e.g. a storm), many assets may need the same status. Is a bulk status change needed?
- A) No, one asset at a time.
- B) Yes, for assets selected from a search result (administrator only), with each change kept in the history.

**Our recommendation:** (A) in the first version, to keep it simple. (B) can be added later if this situation is common.

**Q-44 🟢 Note when the status changes**
When an asset's status changes (e.g. to "Needs maintenance"), must the user explain it?
- A) Nothing required.
- B) A note is required when changing to "Needs maintenance" or "Out of service".
- C) A note and a new photo are required.

**Our recommendation:** (B). The reason for the change is what maintenance teams need, and it costs one line. A new photo every time slows field work.

---

## D. Categories

**Q-20 🟡 Category data**
What is needed for each category? (Arabic and English name, a map icon or symbol, a description.) Are categories a single level, or are there sub-categories? Does each category have its own fields (e.g. lamp type or tree species)?
**Our recommendation:** a bilingual name and an icon, single level, and no category-specific fields in the first version. Category-specific fields multiply the complexity of registration and reporting.

**Q-21 🔴 Deleting a category that has assets**
- A) Deletion is blocked while assets are linked to it.
- B) The category is deactivated (hidden for new assets) and existing assets keep it.
- C) The assets must be moved to another category before deletion.

**Our recommendation:** (A) together with (B).

---

## E. Map

**Q-22 🔴 How the location is set**
The text says "set the asset's geographic location when registering it". Which methods are required?
- A) Clicking on the map only.
- B) The map + the phone's current location (GPS).
- C) (B) + entering coordinates manually.

**Our recommendation:** (B), showing the location accuracy and allowing the pin to be adjusted before saving.

**Q-23 🟡 Required accuracy**
Is normal phone accuracy (a few meters) enough, or is higher accuracy required (GNSS devices or the KSA-CORS network)?
**Why we ask:** low accuracy weakens detection of nearby assets.
**Our recommendation:** phone accuracy is enough for the first version, with the accuracy value shown to the user.

**Q-24 🔴 Nearby assets (duplicate prevention)** — the most important rule that needs your decision:
1. **Distance:** at what distance are two assets considered "nearby"? (e.g. 3 m, 5 m, 10 m, or different per category.)
2. **Scope:**
   - A) Same category only.
   - B) All assets.
3. **System behavior:**
   - A) Block saving.
   - B) A warning showing the nearby assets (photo, number and distance), with the choice to "open the existing asset" or "confirm it is a new asset".
   - C) Show nearby assets without a warning.
4. Does the rule also apply when an asset's location is **edited**?
5. Should the reason for continuing despite the warning be recorded?

**Our recommendation:** same category, with **5 m** as an initial value the administrator can change. Behavior (B) without blocking, because blocking could reject real neighboring assets (consecutive street-light poles, for example). Applies on add and edit, and the reason for continuing is saved. **The distance is a number that needs your decision.**

**Q-25 🟡 Base map**
Does the organization have an approved base map or license (such as ArcGIS or the General Authority for Survey and Geospatial Information maps)? Is a street map, aerial imagery, or both required?
**Our recommendation:** streets + aerial imagery, from a source to be chosen in the technical plan based on your answer.

**Q-26 🟡 Coordinate reference system**
Must coordinates be stored or exported in the national reference frame **KSA-GRF17** (General Authority for Survey and Geospatial Information), or is WGS84, used by web and mobile maps, enough?
**Our recommendation:** WGS84 for the first version, unless you require otherwise.

**Q-27 🟡 Search and filtering**
Which fields are searched? (Asset number, name, notes.) Which criteria are used for filtering? (Category, status, registration date, area or district, an area drawn on the map.)
**Our recommendation:** search by number and name, handling Arabic spelling variants (أ/إ/ا, ة/ه, ى/ي), and filter by category, status and date. Filtering by a drawn area is deferred.

**Q-28 🟢 Distinguishing assets on the map**
Status is shown by color (green = good, orange = needs maintenance, red = out of service), and category by icon. When zoomed out, nearby points are grouped (clustering) showing their count. Is this acceptable?
**Our recommendation:** yes, with one addition: status is also shown by the marker's shape or a label, not by color alone (for color-blind users and screens in bright sunlight; see Q-36). 10,000 points without clustering slow the display and make it hard to read.

**Q-45 🟡 Duplicates found after registration**
Even with the nearby-asset check (Q-24), two records for the same asset may be discovered later. How are they resolved?
- A) The administrator deletes one of them, under the deletion rule in Q-17.
- B) A "merge" that keeps one record and moves the other's history and photo to it.

**Our recommendation:** (A). Merging is complex for a first version, and with soft deletion (Q-17) a wrong deletion can be restored.

**Q-46 🟢 Asset list next to the map**
The text asks for search and browsing on the map (BR-2, BR-5). Is a list (table) view of assets also needed, with the same search and filters, and sorting?
- A) Map only.
- B) Map and list, with switching between them.

**Our recommendation:** (B). A list is faster for finding an asset by number, works better on small screens and with screen readers, and is where export happens (Q-30).

---

## F. Dashboard

**Q-29 🟡 Interactive indicators**
- A) Static numbers and charts, as in the text.
- B) Clicking an indicator (e.g. "Needs maintenance") shows the related assets on the map or in a list.

Are filters (date, area) needed?
**Our recommendation:** (B), without extra filters. High value at limited cost.

**Q-30 🟡 Export and reports**
Does the administrator need to export the asset list (Excel/CSV) or search results? Or printed reports?
**Our recommendation:** Excel/CSV export of search results for the administrator only, and no printed reports in the first version.

**Q-47 🟢 Dashboard: category by status**
The text asks for the number of assets by category and by status separately (BR-6). Is a combined view needed (e.g. how many street-light poles need maintenance)?
- A) Separate counts only, as in the text.
- B) Also a small category × status table.

**Our recommendation:** (B). It answers the most common question ("what needs maintenance, and of which type?") with one small table.

---

## G. General requirements

**Q-31 🟢 Language**
What is the default language? Can the user switch at any time, with the choice saved?
**Our recommendation:** Arabic by default (right-to-left), with switching and the choice saved.

**Q-32 🔴 Mobile use**
Who uses the system on mobile, and for what? (Field registration, or viewing only.) Do users work in areas with weak connectivity?
- A) Connectivity is usually available.
- B) Frequent outages that require working offline.

**Our recommendation:** if (A): no offline mode in the first version, but protect data entry when saving fails (no data loss, and retry without creating duplicates). Full offline support is complex and needs its own study.

**Q-33 🟢 The 50 users**
Is this the total number of registered users or concurrent users? How many are administrators? Is growth expected?
**Our recommendation:** plan for 50 registered users in total (fewer at the same time), a small scale that needs no complex architecture. Please confirm, or tell us how many users may work at the same time.

**Q-34 🟡 Performance**
Are there specific response-time expectations?
**Our recommendation:** the map and lists load within a few seconds on a normal mobile connection.

**Q-35 🔴 Hosting**
Must hosting be inside the Kingdom (the organization's data center or an approved government cloud)?
**Why we ask:** Saudi regulations restrict processing government data on servers outside the Kingdom.
For this assignment: is delivering a version that runs locally (e.g. Docker), with the hosting requirements documented, enough?
**Our recommendation:** yes, deliver a locally runnable version and document the in-Kingdom hosting requirements.

**Q-36 🟢 Accessibility**
Is compliance with WCAG 2.1 level AA, adopted by government entities, required?
**Our recommendation:** follow the basics (color contrast, not relying on color alone to show status, keyboard navigation) without a full formal audit.

**Q-37 🔴 Data classification and protection**
Locations and photos of infrastructure assets may be classified as **restricted** data under national data classification policies. How do you classify them? Is an audit log of logins and operations required?
**Our recommendation:** treat them as "restricted": no access without login, encrypted connections, and an audit log of sensitive operations (add, edit, delete, permission changes).

**Q-48 🟢 Digits in the Arabic interface**
In Arabic, which digits are shown: Arabic-Indic (١٢٣) or Western (123)? This affects asset numbers, counts, dates and coordinates.
- A) Arabic-Indic everywhere.
- B) Western everywhere.
- C) Western for asset numbers and coordinates, Arabic-Indic for the rest.

**Our recommendation:** (B). Asset numbers and coordinates are typed, searched and copied, and mixing two digit sets causes search and data-entry errors.

**Q-49 🟡 Supported browsers and devices**
The system runs in the browser on desktop and mobile (BR-7). Which browsers and devices must be supported? Does the organization use any old devices or a specific browser?
**Our recommendation:** the latest two versions of Chrome, Edge and Safari, on desktop and on Android and iPhone phones. We will test on this list; anything else needs your request.

**Q-50 🟡 Backup, retention and recovery**
The text asks for data protection (BR-7) but not for recovery. Please confirm:
- How often data and photos are backed up (e.g. daily).
- The maximum acceptable data loss after a failure (e.g. one day of entries) and the time to restore (e.g. one working day).
- How long deleted assets and change history are kept.

**Our recommendation:** daily backup of data and photos, kept for 30 days, with a restore tested before delivery. Deleted assets and history are kept until you decide otherwise. For this assignment, the procedure is documented and demonstrated on the locally runnable version (Q-35).

---

## H. Delivery and approval

**Q-38 🔴 Dates**
The technical specification review was planned for Sunday 13/12. What are the approved dates now for the review and for final delivery?

**Q-39 🔴 Approval channel**
How do we record your approval of each phase (written message, email, or a GitHub comment)? Who is authorized to approve?

**Q-40 🟡 Sample data**
Will you provide sample data (assets and categories), or should we create realistic test data for demos and testing?

**Q-41 🟡 Acceptance criteria**
How will you accept the system? (A demo with defined scenarios, or a list of requirements reviewed one by one.)
**Our recommendation:** a demo with scenarios built on the approved features, plus a matrix linking each requirement to its test.

**Q-51 🟢 User guide and training**
Is anything needed at delivery to help users start?
- A) Nothing; the interface should be self-explanatory.
- B) A short user guide in Arabic and English, for the administrator and the viewer.
- C) (B) plus a training session.

**Our recommendation:** (B). A short guide with screenshots is enough for a simple system.

---

## I. Improvement proposals (optional — each needs "approved", "rejected" or "later")

> Based on a study of similar systems. **Nothing is added to the scope without your approval.** Ordered by value versus cost, limited to what directly serves the system's goal.

| ID | Proposal | Problem it solves | Related to |
|---|---|---|---|
| P-01 | **Smart duplicate review:** a screen showing nearby assets with their photos and distances before saving | Duplicate assets (a recurring problem in field inventory systems) | Q-24 |
| P-02 | **Capture current location (GPS)** with accuracy shown and an adjustable pin | Slow registration and inaccurate locations | Q-22, Q-23 |
| P-03 | **Asset change history:** who changed it, when, and what changed | "Condition tracking" and accountability | Q-16 |
| P-04 | **Safe deletion and restore** | Accidental deletion | Q-17 |
| P-05 | **Excel/CSV import** with a preview of errors and duplicates before saving (only if existing data exists) | Re-entering thousands of assets by hand | Q-03 |
| P-06 | **Link indicators to the map:** clicking an indicator shows its assets | Moving from a number to the actual assets | Q-29 |
| P-07 | **Export search results** (Excel/CSV) | Administrative use | Q-30 |

**Deferred — we suggest not including these in the first version** (for information only): offline mode, QR codes for assets, category-specific fields, filtering by a drawn area, AI recognition of assets from photos, maintenance and inspection management, integration with external GIS systems, issue reporting by Viewers. **Reason:** high cost, need their own study, or go beyond the goal of "a simple inventory system".

---

## Decisions table (to fill in)

| ID | Priority | Your decision | Notes |
|---|---|---|---|
| Q-01 | 🔴 | | |
| Q-02 | 🟡 | | |
| Q-03 | 🟡 | | |
| Q-04 | 🟢 | | |
| Q-05 | 🔴 | | |
| Q-06 | 🔴 | | |
| Q-07 | 🟡 | | |
| Q-08 | 🔴 | | |
| Q-09 | 🟢 | | |
| Q-10 | 🔴 | | |
| Q-11 | 🔴 | | |
| Q-12 | 🟡 | | |
| Q-13 | 🟡 | | |
| Q-14 | 🟡 | | |
| Q-15 | 🟢 | | |
| Q-16 | 🔴 | | |
| Q-17 | 🔴 | | |
| Q-18 | 🟢 | | |
| Q-19 | 🟢 | | |
| Q-20 | 🟡 | | |
| Q-21 | 🔴 | | |
| Q-22 | 🔴 | | |
| Q-23 | 🟡 | | |
| Q-24 | 🔴 | | |
| Q-25 | 🟡 | | |
| Q-26 | 🟡 | | |
| Q-27 | 🟡 | | |
| Q-28 | 🟢 | | |
| Q-29 | 🟡 | | |
| Q-30 | 🟡 | | |
| Q-31 | 🟢 | | |
| Q-32 | 🔴 | | |
| Q-33 | 🟢 | | |
| Q-34 | 🟡 | | |
| Q-35 | 🔴 | | |
| Q-36 | 🟢 | | |
| Q-37 | 🔴 | | |
| Q-38 | 🔴 | | |
| Q-39 | 🔴 | | |
| Q-40 | 🟡 | | |
| Q-41 | 🟡 | | |
| Q-42 | 🟡 | | |
| Q-43 | 🟢 | | |
| Q-44 | 🟢 | | |
| Q-45 | 🟡 | | |
| Q-46 | 🟢 | | |
| Q-47 | 🟢 | | |
| Q-48 | 🟢 | | |
| Q-49 | 🟡 | | |
| Q-50 | 🟡 | | |
| Q-51 | 🟢 | | |
| P-01 … P-07 | — | | Approved / Rejected / Later for each proposal |

> 🟢 questions can be answered in one line: "Agree with all 🟢 recommendations".
