# GeoAssets — Questions and Proposals for the Business Owner

> **Status:** Draft v1.4 — not yet sent to the Business Owner; no answers received. (Which version is published in the repository is recorded in `SUBMISSION_READINESS_v1.md`.)
> **Revision notes:**
> - v1.0 (2026-12-14): Q-01–Q-41 and P-01–P-07, written before the project's consultant skill existed.
> - v1.0 + gap pass (2026-12-14): Q-42–Q-51 added with the `geo-business-consultant` skill ([`GAP_ANALYSIS_v1.md`](GAP_ANALYSIS_v1.md)); Q-28 and Q-33 revised.
> - v1.1 (2026-12-14): after an independent read-only review by Codex and a review by Claude. No question was removed or renumbered. Questions that held several decisions now have lettered subitems (e.g. Q-24a–Q-24g) so each can be answered on its own. Changed: Q-01, Q-02, Q-03, Q-04, Q-07, Q-08, Q-09, Q-10, Q-14–Q-21, Q-23–Q-30, Q-32–Q-47, Q-49–Q-51. Priorities raised to 🟡: Q-04, Q-09, Q-15, Q-19, Q-33, Q-36. Proposals now state cost and source.
> - v1.2 (2026-12-14): after the AGY review of the recordings (guidance G13–G18). Every option now has its pros and cons (G14); yes/no and factual questions keep a reasoned recommendation. Q-39 reframed: the manager acts as the Business Owner for this assignment (G13). New Q-52 on design system and visual identity (G15).
> - v1.3 (2026-12-14): sources corrected (P-01 cites BR-5, the map requirement that includes nearby assets; P-03 cites BR-1 and BR-3). "Decisions needed first" now names all 16 🔴 questions in two batches (11 + 5). Added guidance on what not to post publicly. Clarified that the Approved Business is written from the official requirements plus recorded decisions and approved changes. After a read-only Codex re-review: Q-18's recommendation now matches Q-16 (location history only with C); Q-24g options now have pros and cons.
> - v1.4 (2026-12-14): wording only, after a read-only review of the Arabic copy by Antigravity and of the whole repository by Codex. Added a key to the BR codes; the approval method in "How to reply" now depends on Q-39c; one decisions-table row per proposal; a note on why Q-42–Q-52 appear out of order; the deferred list is framed as a suggestion; Q-41 no longer refers to an internal deferral. Arabic copy: clearer terms (option letter, user types, location marker, base map, status names as in the official text, units and dates). No question, option or recommendation changed.
> **Reference:** the official business requirements ([`BUSINESS_REQUIREMENTS.md`](../00-assignment/BUSINESS_REQUIREMENTS.md)), as received, unmodified.
> **Requirement codes:** BR-1 to BR-7 refer, in order, to the sections of the official requirements: business overview, users, asset management, asset categories, interactive map, dashboard, general requirements.
> **Principle:** we have not assumed any answer. Every "recommendation" below is a consultant's opinion based on a study of similar systems, and it only applies once you approve it.
> **Client copy:** the formal Arabic version for sending is [`client-copy-ar/BO_QUESTIONS_v1_AR.md`](client-copy-ar/BO_QUESTIONS_v1_AR.md). This English file is the source; any change here must be mirrored there.

## How to reply

- For each question, replying with the option letter is enough (e.g. `Q-05: B`), or "agree with the recommendation", or a different opinion in your own words.
- **Priority:**
  - 🔴 = blocks analysis and design; we need it first.
  - 🟡 = important before the technical plan.
  - 🟢 = low impact; you can accept our recommendation with a short written reply (e.g. "Agree with all 🟢 recommendations"). No reply is not taken as agreement.
- Where a question has subitems, answer each one (e.g. `Q-24a: 5 m`, `Q-24c: B`), or write "Q-24: agree with the recommendation".
- Each answer is recorded as a decision when it arrives. If you agree with the approval method we propose in Q-39c, the Approved Business is then written from the official requirements plus your recorded decisions and approved changes, and you approve the complete document once, by version.
- **Please do not post** passwords or other credentials, real asset data, sensitive locations, personal data or internal policies in a public place (including GitHub). Send them through an authorized private channel; we publish only a cleaned summary of the decisions that you approve.
- A **decisions table** at the end of the file can be filled in directly.

---

## Decisions needed first

All 16 🔴 questions block the analysis. If time is short, please answer them in two batches:
- **First batch (11):** **Q-05** (who registers assets), **Q-08** (what the Viewer sees), **Q-10** (asset number), **Q-16** (history), **Q-17** (deletion), **Q-24** (nearby assets), **Q-32** (mobile use), **Q-35** (hosting), **Q-37** (data classification), **Q-38** (dates) and **Q-39** (approval).
- **Remaining 🔴 (5), also needed before design:** **Q-01** (system boundaries), **Q-06** (account creation), **Q-11** (mandatory fields), **Q-21** (deleting a used category) and **Q-22** (how the location is set).

The 🟡 and 🟢 questions follow; all are listed in the decisions table at the end.

---

## A. Overall scope

**Q-01 🔴 System boundaries**
The text says "inventory field assets, record their data and locations, and track their condition".
Is this version **inventory and condition tracking only**, or is maintenance management (reports or work orders) expected later?
- A) Inventory and condition tracking only. — **Pros:** smallest scope, fastest delivery. **Cons:** maintenance later may need rework.
- B) Inventory and condition tracking now; maintenance may be requested later as a separate scope. — **Pros:** simple now; the door stays open. **Cons:** later maintenance is a separate request and cost.
- C) Includes maintenance from now. — **Pros:** one system for inventory and maintenance. **Cons:** much larger scope; does not fit "a simple system" or the timeline.

**Our recommendation:** (B). Keeps the first version simple. It does not commit us to extra design work for maintenance now; if you want specific future compatibility, please name it.

**Q-02 🟡 Geographic coverage**
- **Q-02a** What area does the organization cover (a city, a municipality, or several regions)? Please send the approved boundary if one exists.
- **Q-02b** What happens when an asset is registered outside that area?
  - A) No restriction. — **Pros:** simplest; no boundary data needed. **Cons:** assets can be saved far outside your area by mistake.
  - B) Warning when registering outside the boundary. — **Pros:** catches mistakes without stopping real edge cases. **Cons:** needs an approved boundary.
  - C) Block registration outside the boundary. — **Pros:** strongest protection. **Cons:** blocks valid assets near the edge if the boundary is imprecise.

**Our recommendation:** Q-02b (B) if you have an approved boundary, otherwise (A).

**Q-03 🟡 Existing data**
Are assets already recorded somewhere (Excel, a GIS system, or on paper)? Roughly how many?
**Why we ask:** if so, **importing the data** with validation before saving becomes very valuable (proposal P-05). If not, we defer it.
**Our recommendation:** please tell us what exists; we suggest import (P-05) only if there are more records than can reasonably be entered by hand.

**Q-04 🟡 Integration**
Is integration with any other platform or system required (the organization's GIS platform, or municipal systems)?
- A) No integration in the first version. — **Pros:** keeps the first version simple and on time. **Cons:** data stays separate from other systems.
- B) Integration required (please name the system and what must be exchanged). — **Pros:** no double entry across systems. **Cons:** needs access, data agreements and its own testing; adds time.

**Our recommendation:** (A). Any integration needs access, data agreements and its own testing, so it should be a separate, explicit decision.

---

## B. Users and permissions

**Q-05 🔴 Who actually registers assets?**
The text limits adding, editing and deleting to the **System Administrator**. Is the person surveying assets in the field the System Administrator?
- A) Yes, only the System Administrator registers assets (two roles, as in the text). — **Pros:** matches the text; only two roles. **Cons:** every field surveyor can also delete assets and manage categories.
- B) There are field survey staff who need add/edit permission without managing categories or users (i.e. a third role). — **Pros:** field staff get only what they need. **Cons:** adds a third role, which is an addition to the text.
- C) Other.

**Why we ask:** it determines the design of the mobile registration screen and who can delete.
**Our recommendation:** (A) unless the number of field staff is large. (B) is an addition to the text and needs your explicit approval.

**Q-06 🔴 Account creation**
Who creates user accounts and assigns their roles?
- A) The System Administrator, inside the system. — **Pros:** simple, full control by the administrator. **Cons:** accounts are managed by hand.
- B) Self-registration followed by administrator approval. — **Pros:** less work for the administrator. **Cons:** needs a registration and approval flow; risk of unwanted sign-ups.
- C) The organization's existing accounts (Active Directory). — **Pros:** same login as other work systems. **Cons:** needs access to your directory and IT coordination.
- D) The national single sign-on (Nafath). — **Pros:** national identity, strong verification. **Cons:** approval through official channels; not practical for a first version.

**Our recommendation:** (A). Integrating with Nafath requires approval through official channels and does not suit a first version.

**Q-07 🟡 Login and security**
- **Q-07a** Does your organization have a security policy that applies to this system (passwords, session timeout, account lock after failed attempts, two-factor authentication)? If yes, please share the relevant parts.
- **Q-07b** If there is none: may we propose a policy in the technical plan for your approval?

**Our recommendation:** Q-07b yes. We would propose strong passwords, a session timeout after inactivity and a temporary lock after failed attempts, with exact values for your approval.

**Q-08 🔴 What can the Viewer see?**
The text gives the administrator "all data **and indicators**", and gives the Viewer "assets, search and the map" without mentioning indicators. Please answer each item:

| Item | Allowed? |
|---|---|
| Dashboard | ? |
| Asset photo | ? |
| Notes | ? |
| All areas (or a specific area) | ? |
| Data export (if approved) | ? |

**Our recommendation:** the Viewer sees the indicators for all areas and cannot export data. Whether the Viewer sees **photos and notes** depends on your data classification (Q-37) and the photo rules (Q-13): photos and free-text notes can contain personal or sensitive details (people, vehicle plates, names), so we do not assume they are safe to show.

**Q-09 🟡 Administrators**
- **Q-09a** Is there more than one System Administrator? Does the administrator also manage user accounts (add, disable, change role)? (Who creates accounts is asked in Q-06.)
- **Q-09b** If two administrators edit the same asset at the same time, what should happen?
  - A) The later save replaces the earlier one. — **Pros:** simplest. **Cons:** an update can be lost without anyone noticing.
  - B) The second person is warned that the asset changed and reviews it before saving. — **Pros:** no silent loss; little extra work for users. **Cons:** one more step in a rare case.
  - C) Only one person can edit an asset at a time. — **Pros:** no conflicts at all. **Cons:** a forgotten open edit blocks others.

**Our recommendation:** Q-09a: yes to both, so the organization does not depend on one person. Q-09b: (B), so no condition update is lost without anyone noticing, without the complexity of locking. How this is built is decided later in the technical plan.

---

## C. Asset data

**Q-10 🔴 Asset number and name**
- **Q-10a** How is the asset number created?
  - A) Entered manually (does the organization have existing numbering or tags?). — **Pros:** keeps existing tags or numbering. **Cons:** typing errors and duplicate numbers.
  - B) Generated automatically by the system (e.g. `LGT-000123`). — **Pros:** no typing errors; always unique. **Cons:** does not match old numbers on existing tags.
  - C) Automatic, with an optional field for an old reference number (an addition to the text). — **Pros:** unique numbers plus the old reference. **Cons:** one more field (an addition to the text).
- **Q-10b** Must the asset number be **unique** across the system, and stay unchanged if the asset's category is corrected later?
- **Q-10c** May two assets have the **same name** (e.g. "Street light")?

**Our recommendation:** Q-10a (C); Q-10b yes to both, so a number always points to the same asset; Q-10c yes, names may repeat, because the number identifies the asset and similar assets often share a name.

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
- **Q-14a** What does the date mean?
  - A) The date the asset was entered into the system (automatic). — **Pros:** automatic and always correct. **Cons:** not the real survey date if entry is delayed.
  - B) The date of the field survey (entered by the user). — **Pros:** records when the asset was actually checked. **Cons:** manual entry can be wrong.
- **Q-14b** How is it displayed: Gregorian, Hijri, or both?

**Our recommendation:** Q-14a (A) automatic; Q-14b Gregorian, with Hijri as an optional display (this adds some work).

**Q-15 🟡 Statuses**
Is the list of three statuses **fixed**, or can the administrator add statuses? What is the default status of a new asset?
**Our recommendation:** fixed, because the indicators, map colors and filters are built on these three. No default status; the user chooses.

**Q-16 🔴 Condition tracking and change history**
The text says "track their condition". Is showing the **current status** enough, or is a **history** of status changes required (who changed it and when)?
- A) Current status only. — **Pros:** simplest. **Cons:** no record of who changed what, or when.
- B) History of status changes. — **Pros:** shows how condition changed over time. **Cons:** other changes (location, photo) are not recorded.
- C) History of all changes to the asset. — **Pros:** full accountability. **Cons:** more storage, a history screen and tests.

**Our recommendation:** (C) in a simple form: who changed it, when, and what changed. It supports accountability; it adds storage, a history view and tests, so it is an addition you should approve explicitly. Several other answers (Q-18, Q-42, Q-43) depend on this choice.

**Q-17 🔴 Deletion**
- **Q-17a** How is an asset deleted?
  - A) Permanent deletion (with confirmation). — **Pros:** simple; data is really gone. **Cons:** a mistake cannot be undone.
  - B) Soft deletion (archiving) with the ability to restore. — **Pros:** mistakes can be undone. **Cons:** deleted records must be excluded everywhere (counts, map, nearby check).
- **Q-17b** Do deleted assets count in the indicators?

**Our recommendation:** Q-17a (B); Q-17b no.

**Q-18 🟢 Moving an asset's location**
Can an existing asset's location change (relocation or correction)?
**Our recommendation:** yes. Whether the previous location is kept depends on your answer to Q-16: it is kept only with (C), history of all changes; (B) records status changes only.

**Q-19 🟡 Location geometry**
Are all assets **points**, or are there linear or area assets (such as networks or parks)?
**Our recommendation:** points only in the first version, which is what the examples in the text suggest (poles, trees, signboards). Lines or areas would change the data model, the map and the duplicate check.

> Questions Q-42 to Q-52 were added later; they are placed in the section they belong to, and the earlier numbers were kept so that references do not change.

**Q-42 🟡 Replacing an asset** — *type: clarification*
The text lists "Out of service" as a status (BR-3) but does not say what happens when an asset is **replaced** (e.g. a pole knocked down and a new one installed in the same place).
- A) Edit the same record (new photo and status). — **Pros:** simplest; one record per location. **Cons:** the old asset's history mixes with the new one.
- B) Keep the old asset as "Out of service" and register the new one as a new asset with a new number. — **Pros:** each number stays tied to one physical asset. **Cons:** the old record stays on the map and in counts.
- C) Delete the old asset and register the new one. — **Pros:** clean map. **Cons:** the old asset's record is lost (unless deletion is soft, Q-17).
- D) (B), plus a "replaced by / replaces" link between the two records (an addition). — **Pros:** clear link between old and new. **Cons:** extra field and screen work.

**Our recommendation:** (B). Each number stays tied to one physical asset, the old record still counts under "Out of service", and the nearby-asset check (Q-24) shows it so the user confirms the replacement instead of creating an accidental duplicate. Whether the old data is visible as history depends on Q-16.

**Q-43 🟢 Changing the status of many assets at once** — *type: optional addition*
After an event (e.g. a storm), many assets may need the same status. Is a bulk status change needed?
- A) No, one asset at a time. — **Pros:** simple; each change is deliberate. **Cons:** slow after an event that affects many assets.
- B) Yes, for assets selected from a search result (administrator only). — **Pros:** fast after storms or campaigns. **Cons:** a wrong selection changes many assets at once.

**Our recommendation:** (A) in the first version, to keep it simple. (B) can be added later if this situation is common.

**Q-44 🟢 Note when the status changes** — *type: optional addition*
When an asset's status changes (e.g. to "Needs maintenance"), must the user explain it?
- A) Nothing required. — **Pros:** fastest for the user. **Cons:** the reason for a change is unknown later.
- B) A short reason is required when changing to "Needs maintenance" or "Out of service". — **Pros:** the reason is kept with little effort. **Cons:** one more field when the status gets worse.
- C) A reason and a new photo are required. — **Pros:** strongest evidence. **Cons:** slows field work every time.

**Our recommendation:** (B). We expect the reason to help whoever follows up on the asset (our assumption); it is stored with the status change, separate from the asset's notes. A new photo every time would slow field work.

---

## D. Categories

**Q-20 🟡 Category data**
- **Q-20a** What is needed for each category? (Arabic and English name, a map icon, a description.)
- **Q-20b** Are categories a single level, or are there sub-categories?
- **Q-20c** Does each category need its own fields (e.g. lamp type or tree species)?

**Our recommendation:** Q-20a bilingual name and icon; Q-20b single level; Q-20c no in the first version, because category-specific fields multiply the complexity of registration and reporting.

**Q-21 🔴 Deleting a category that has assets**
- A) Deletion is blocked while assets are linked to it; nothing else. — **Pros:** no asset loses its category. **Cons:** unused categories stay in every list.
- B) Deletion is blocked, but the category can be deactivated (hidden for new assets) while existing assets keep it. — **Pros:** no orphan assets, and old categories disappear from new entries. **Cons:** one more status for categories.
- C) The assets must be moved to another category before deletion. — **Pros:** the old category can really be removed. **Cons:** moving many assets is work and a risk of mistakes.

**Our recommendation:** (B). No asset is left without a category, and unused categories stop appearing.

---

## E. Map

**Q-22 🔴 How the location is set**
The text says "set the asset's geographic location when registering it". Which methods are required?
- A) Clicking on the map only. — **Pros:** simple; works on any device. **Cons:** slow in the field; a pin far from the real spot.
- B) The map + the phone's current location (GPS). — **Pros:** fast and closer to the real location in the field. **Cons:** GPS accuracy varies (see Q-23).
- C) (B) + entering coordinates manually. — **Pros:** exact entry when coordinates are known. **Cons:** more screens and input checks.

**Our recommendation:** (B), showing the location accuracy and allowing the pin to be adjusted before saving.

**Q-23 🟡 Location tolerance**
How far can a recorded location be from the real one and still be acceptable (e.g. 3 m, 10 m)? If a phone reports a worse accuracy than that, should the system warn the user or prevent saving?
**Why we ask:** phone GPS accuracy varies (often several meters); the tolerance affects the nearby-asset check (Q-24).
**Our recommendation:** show the accuracy reported by the phone and warn (not block) when it is worse than the tolerance you set; higher-accuracy equipment only if you require it.

**Q-24 🔴 Nearby assets (duplicate prevention)** — the most important rule that needs your decision. Please answer each part:
- **Q-24a Distance:** at what distance are two assets "nearby"? (e.g. 3 m, 5 m, 10 m, or different per category.)
- **Q-24b Scope:** A) same category only; B) all assets.
  - (A) **Pros:** fewer false warnings (neighbouring assets of other types). **Cons:** a duplicate saved under the wrong category is missed.
  - (B) **Pros:** also catches a duplicate saved under the wrong category. **Cons:** many warnings where different assets stand close together.
- **Q-24c Behavior:** A) block saving; B) a warning showing the nearby assets (photo, number and distance), with the choice to open the existing asset or confirm it is new; C) show nearby assets without a warning.
  - (A) **Pros:** no duplicate can be saved. **Cons:** rejects real neighbouring assets (consecutive poles).
  - (B) **Pros:** the user decides with the photo, number and distance in view. **Cons:** relies on the user's judgment.
  - (C) **Pros:** no interruption. **Cons:** duplicates are easy to miss.
- **Q-24d Override:** if saving continues despite the warning, must a reason be recorded? Who may continue?
- **Q-24e Edit:** does the rule also apply when an asset's location is **edited**?
- **Q-24f Changing the distance later:** may the administrator change the distance after delivery?
- **Q-24g Restricted areas (only if Q-08 limits areas):** when the nearby asset is in an area the user may not see, what should the warning reveal? A) nothing; B) a general warning asking an administrator to check, without showing the other asset's details.
  - (A) **Pros:** reveals nothing about restricted areas. **Cons:** a duplicate there is never noticed.
  - (B) **Pros:** the duplicate can still be caught, by someone allowed to see it. **Cons:** the warning itself shows that an asset exists nearby; one more step for the administrator.

**Our recommendation:** Q-24a **5 m** as a starting value (a number that needs your decision); Q-24b same category; Q-24c (B), because blocking could reject real neighboring assets (consecutive street-light poles, for example); Q-24d yes, a short reason, by anyone allowed to register assets; Q-24e yes; Q-24f yes; Q-24g (B).

**Q-25 🟡 Base map**
- **Q-25a** Does the organization have an approved base map or license (such as ArcGIS or the General Authority for Survey and Geospatial Information maps)? Is a street map, aerial imagery, or both required?
- **Q-25b** May real asset locations be sent to an external map provider when the map is displayed?
  - A) Only to providers your organization approves. — **Pros:** good maps with your control over providers. **Cons:** needs a provider approval step.
  - B) No external processing of real asset data. — **Pros:** no location data leaves your control. **Cons:** fewer map options; may need a self-hosted map.
  - C) External services for demonstration data only, until you approve one for real data. — **Pros:** demos can start at once. **Cons:** the real-data decision is postponed.

**Our recommendation:** Q-25a streets + aerial imagery, from a source chosen in the technical plan based on your answer; Q-25b (A), with the provider named for your approval.

**Q-26 🟡 Coordinate standards**
Does your organization require a specific coordinate reference system for **data you receive or deliver** (for example the national frame **KSA-GRF17** of the General Authority for Survey and Geospatial Information), or must the system exchange data with a GIS platform that uses one?
- A) No specific requirement; standard web/GPS coordinates (WGS84) are acceptable for exchange. — **Pros:** standard for web maps and phones; no conversion needed. **Cons:** may not match an official dataset you use.
- B) Data must be deliverable in a named system (please specify). — **Pros:** matches your official standard. **Cons:** conversion must be built and tested.
- C) Must match an existing organizational GIS (please name it). — **Pros:** data fits your existing GIS. **Cons:** depends on access to that system and its rules.

**Our recommendation:** (A) unless you have an organizational standard. How coordinates are stored and how distances are calculated inside the system are technical decisions we will document in the technical plan.

**Q-27 🟡 Search and filtering**
- **Q-27a** Which fields are searched? (Asset number, name, notes.)
- **Q-27b** Which filters are needed? (Category, status, registration date, area or district, an area drawn on the map.)

**Our recommendation:** Q-27a number and name, handling Arabic spelling variants (أ/إ/ا, ة/ه, ى/ي); Q-27b category, status and date. Filtering by a drawn area is deferred.

**Q-28 🟢 Distinguishing assets on the map**
We propose: status shown by color **and** by the marker's shape or a label (green = good, orange = needs maintenance, red = out of service), and category by icon. When zoomed out, nearby points are grouped (clustering) showing their count. Is this acceptable?
**Our recommendation:** yes. Not relying on color alone helps color-blind users and screens in bright sunlight (see Q-36); 10,000 points without clustering slow the display and make it hard to read.

**Q-45 🟡 Duplicates found after registration** — *type: clarification*
Even with the nearby-asset check (Q-24), two records for the same asset may be discovered later. How are they resolved?
- A) The administrator deletes one of them, under the deletion rule in Q-17. — **Pros:** simple; uses the deletion rule already chosen. **Cons:** data from the deleted record is not combined.
- B) A "merge" that keeps one record and moves the other's data to it (an addition). — **Pros:** keeps the best data from both records. **Cons:** complex for a first version.

**Our recommendation:** (A). Merging is complex for a first version; if you choose soft deletion in Q-17, a wrong deletion can be restored.

**Q-46 🟢 Asset list next to the map** — *type: clarification*
The text asks for search and browsing on the map (BR-2, BR-5). Should search results also appear in a list (table) with sorting?
- A) Map only. — **Pros:** as in the text; less work. **Cons:** finding an asset by number is slower, especially on phones.
- B) Map and list, with switching between them. — **Pros:** fast lookup; better on small screens and with screen readers. **Cons:** one more view to build and test.

**Our recommendation:** (B). A list is faster for finding an asset by number and works better on small screens and with screen readers.

---

## F. Dashboard

**Q-29 🟡 Interactive indicators**
- **Q-29a** A) Counts only, as in the text. B) Clicking an indicator (e.g. "Needs maintenance") shows the related assets on the map or in a list.
  - (A) **Pros:** as in the text. **Cons:** moving from a number to the assets needs a separate search.
  - (B) **Pros:** one click from a number to its assets. **Cons:** an addition to build and test.
- **Q-29b** Are dashboard filters (date, area) needed?

**Our recommendation:** Q-29a (B), an addition with high value at limited cost; Q-29b no.

**Q-30 🟡 Export and reports**
Does the administrator need to export the asset list (Excel/CSV) or search results? Or printed reports?
**Our recommendation:** Excel/CSV export of search results for the administrator only (an addition to the text), and no printed reports in the first version. Export does not depend on the list view in Q-46.

**Q-47 🟢 Dashboard: category by status** — *type: optional addition*
The text asks for the number of assets by category and by status separately (BR-6). Is a combined view needed (e.g. how many street-light poles need maintenance)?
- A) Separate counts only, as in the text. — **Pros:** as in the text. **Cons:** "what needs maintenance, of which type?" needs two looks.
- B) Also a small category × status table. — **Pros:** answers that question at a glance. **Cons:** one more table on the dashboard.

**Our recommendation:** (B). We expect "what needs maintenance, and of which type?" to be a frequent question (our assumption); one small table answers it.

---

## G. General requirements

**Q-31 🟢 Language**
What is the default language? Can the user switch at any time, with the choice saved?
**Our recommendation:** Arabic by default (right-to-left), with switching and the choice saved.

**Q-32 🔴 Mobile use**
- **Q-32a** Who uses the system on mobile, and for what? (Field registration, or viewing only.)
- **Q-32b** How is connectivity in the field? A) usually available; B) frequent outages.
- **Q-32c** If outages are frequent: is working offline required in the first version?

**Our recommendation:** if Q-32b is (A): no offline mode in the first version, but data entry is protected when saving fails (no data loss, and retry without creating duplicates). Full offline support is complex and needs its own study.

**Q-33 🟡 The 50 users**
- **Q-33a** How many user accounts in total, and how many are administrators?
- **Q-33b** At the busiest time, how many users may be working at the same moment, and when does that happen (e.g. start of a shift)?
- **Q-33c** Is growth expected in users or assets?

**Our recommendation:** please confirm the numbers. Until you do, we will not treat "50 users" as 50 users working at the same time; the performance tests will use the figure you give in Q-33b.

**Q-34 🟡 Performance expectations**
For each action, which expectation fits your users? Please also say the usual connection (office network, or 4G in the field).

| Action | A) about 2 seconds | B) about 5 seconds | C) no specific expectation |
|---|---|---|---|
| Opening the map with all assets | | | |
| Search results | | | |
| Saving an asset with its photo | | | |
| Opening the dashboard | | | |

**Our recommendation:** (B) for opening the map on 4G and (A) for the other actions. After your answer we turn it into measurable test criteria (for example, the share of requests that must meet the time, with 10,000 assets and the users from Q-33b) and present them in the technical plan for your approval.

**Q-35 🔴 Hosting**
- **Q-35a** Does your organization require the system and its data to be hosted inside the Kingdom (its own data center or an approved government cloud)? Please tell us which policies apply to you; Saudi government entities are commonly subject to data-residency and cybersecurity requirements (for example from the National Cybersecurity Authority and the National Data Management Office), but applicability is for you to confirm.
- **Q-35b** For this assignment, is delivering a version that runs locally (e.g. with Docker), with the hosting requirements documented, acceptable?

**Our recommendation:** Q-35a: we follow your answer; Q-35b: yes.

**Q-36 🟡 Accessibility**
- **Q-36a** Does your organization require a specific accessibility standard or level? (WCAG level AA, version 2.1 or 2.2, is commonly referenced for Saudi government digital services; please confirm what applies to you.)
- **Q-36b** Is a formal accessibility audit or report required at delivery?

**Our recommendation:** Q-36a: follow the basics (color contrast, not relying on color alone, keyboard navigation, labels) unless you require a level; Q-36b no formal audit in the first version.

**Q-37 🔴 Data classification and protection**
- **Q-37a** How does your organization classify asset locations and photos? (National data classification policies define levels such as Public and Restricted; infrastructure locations may need protection.)
- **Q-37b** Is an audit log of logins and operations required?

**Our recommendation:** until you classify the data, treat it as restricted: no access without login, encrypted connections; Q-37b yes, for sensitive operations (add, edit, delete, permission changes).

**Q-48 🟢 Digits in the Arabic interface**
In Arabic, which digits are shown: Arabic-Indic (١٢٣) or Western (123)? This affects asset numbers, counts, dates and coordinates.
- A) Arabic-Indic everywhere. — **Pros:** looks fully Arabic. **Cons:** typing, searching and copying numbers becomes error-prone.
- B) Western everywhere. — **Pros:** one digit set; no search or entry errors. **Cons:** less traditional for Arabic readers.
- C) Western for asset numbers and coordinates, Arabic-Indic for the rest. — **Pros:** familiar look for counts and dates. **Cons:** two digit sets on one screen can confuse.

**Our recommendation:** (B). Asset numbers and coordinates are typed, searched and copied, and mixing two digit sets causes search and data-entry errors.

**Q-52 🟡 Design system and visual identity** — *type: clarification*
The text asks for a simple, easy experience (BR-7) but says nothing about appearance. Must the system follow a specific identity or design system?
- A) No requirement; we propose a simple design system for your approval in the design phase. — **Pros:** free to optimize for field use and Arabic/English. **Cons:** may not match your other systems.
- B) Use your organization's identity (logo, colors, fonts); please send the files. — **Pros:** looks like your other systems. **Cons:** needs your brand files and may need checks for color contrast.
- C) Follow a government design system that applies to you (please name it). — **Pros:** consistent with other government services; common components are already defined. **Cons:** more rules to study and follow.

**Our recommendation:** (C) if such a system applies to you; otherwise (B) if you have brand files, or (A). In every case the screens are shown to you for approval before any code (Approved Design).

**Q-49 🟡 Supported browsers and devices** — *type: clarification*
The system runs in the browser on desktop and mobile (BR-7). Which browsers and devices must be supported? Does the organization use any old devices or a specific browser?
**Our recommendation:** the latest two major versions, at the delivery date, of Chrome and Edge on desktop and Android, and Safari on iPhone and desktop. If you approve this list, we test on it; anything else needs your request.

**Q-50 🟡 Backup, recovery and retention** — *type: clarification*
The text asks for data protection (BR-7) but not for recovery.
- **Q-50a** Recovery targets: the maximum acceptable data loss after a failure, and the time to restore service.
- **Q-50b** Backup: how often data and photos are backed up, and for how long backups are kept.
- **Q-50c** Retention: how long deleted assets and change history are kept.

**Our recommendation:** Q-50a at most one day of entries lost, and service restored within one working day; Q-50b daily, kept 30 days, with a restore tested before delivery; Q-50c please decide: keeping them indefinitely helps accountability but keeps personal or sensitive data longer. For this assignment, the procedure is documented and demonstrated on the locally runnable version (Q-35b).

---

## H. Delivery and approval

**Q-38 🔴 Dates**
The technical specification review was planned for Sunday 13/12, which has passed. Please give the current dates for:
- **Q-38a** your answers to these questions;
- **Q-38b** the technical specification review (management checkpoint);
- **Q-38c** final delivery.

**Q-39 🔴 Approval**
- **Q-39a** From your guidance, we understand that for this assignment you act as the Business Owner and approve the business decisions and each phase. Please confirm, or name another approver.
- **Q-39b** Which written channel counts as approval (email, written message, or a GitHub comment)?
- **Q-39c** Do you approve answers one by one, followed by one approval of the complete Approved Business version?

**Our recommendation:** Q-39b a written reply from you (email or written message), so each decision has a date and a source; Q-39c yes: each answer is recorded as a decision when it arrives, and the complete document is approved once, by version.

**Q-40 🟡 Sample data**
Will you provide sample data (assets and categories), or should we create realistic test data for demos and testing?
**Our recommendation:** we create synthetic test data (no real locations) unless you provide an approved sample.

**Q-41 🟡 Acceptance criteria**
How will you accept the system? (A demo with defined scenarios, or a list of requirements reviewed one by one.)
**Our recommendation:** a demo with scenarios built on the approved features, plus a simple list linking each requirement to the test that shows it. This is lightweight traceability, without a detailed quality matrix in the first version.

**Q-51 🟢 User guide and training** — *type: optional addition*
Is anything needed at delivery to help users start?
- A) Nothing; the interface should be self-explanatory. — **Pros:** no extra work. **Cons:** new users learn by trial.
- B) A short user guide in Arabic and English, for the administrator and the viewer. — **Pros:** quick start for new users at low cost. **Cons:** the guide must be kept up to date.
- C) (B) plus a training session. — **Pros:** fastest adoption. **Cons:** needs a scheduled session.

**Our recommendation:** (B). A short guide with screenshots is enough for a simple system.

---

## I. Improvement proposals (optional — each needs "approved", "rejected" or "later")

> Based on a study of similar systems. **Nothing is added to the scope without your approval.** Ordered by value versus cost, limited to what directly serves the system's goal.

| ID | Proposal | Problem it solves | Cost / risk | Source | Related to |
|---|---|---|---|---|---|
| P-01 | **Smart duplicate review:** a screen showing nearby assets with their photos and distances before saving | Duplicate assets | Medium: needs the Q-24 rules; one more step when registering | Business reasoning from BR-5 (identify nearby assets to avoid duplicates); see the [comparison](research/FEATURE_COMPARISON.md) | Q-24 |
| P-02 | **Capture current location (GPS)** with accuracy shown and an adjustable pin | Slow registration and inaccurate locations | Low to medium: accuracy depends on the device | Common in field collection apps; see the [comparison](research/FEATURE_COMPARISON.md) | Q-22, Q-23 |
| P-03 | **Asset change history:** who changed it, when, and what changed | "Condition tracking" and accountability | Medium: storage, a history view, tests. Q-16 decides the scope; this proposal does not override it | Business reasoning from BR-1 ("track their condition") and BR-3 (statuses) | Q-16 |
| P-04 | **Safe deletion and restore** | Accidental deletion | Low to medium: deleted items need excluding from counts and the nearby check | Business reasoning | Q-17 |
| P-05 | **Excel/CSV import** with a preview of errors and duplicates before saving (only if existing data exists) | Re-entering many assets by hand | Medium to high: validation and duplicate rules; only worth it if Q-03 shows existing data | Business reasoning; see the [comparison](research/FEATURE_COMPARISON.md) | Q-03 |
| P-06 | **Link indicators to the map:** clicking an indicator shows its assets | Moving from a number to the actual assets | Low | Business reasoning from BR-6 | Q-29 |
| P-07 | **Export search results** (Excel/CSV) | Administrative use | Low; exported files leave the system, so it depends on Q-37 | Business reasoning | Q-30 |

Where a proposal and a question cover the same topic, the answer to the question decides the scope.

**Ideas we suggest postponing until after the first version** (for information only; your decision): offline mode, QR codes for assets, category-specific fields, filtering by a drawn area, AI recognition of assets from photos, maintenance and inspection management, integration with external GIS systems, issue reporting by Viewers. **Reason:** high cost, need their own study, or go beyond the goal of "a simple inventory system".

---

## Decisions table (to fill in)

| ID | Priority | Your decision | Notes |
|---|---|---|---|
| Q-01 | 🔴 | | |
| Q-02 | 🟡 | | |
| Q-03 | 🟡 | | |
| Q-04 | 🟡 | | |
| Q-05 | 🔴 | | |
| Q-06 | 🔴 | | |
| Q-07 | 🟡 | | |
| Q-08 | 🔴 | | |
| Q-09 | 🟡 | | |
| Q-10 | 🔴 | | |
| Q-11 | 🔴 | | |
| Q-12 | 🟡 | | |
| Q-13 | 🟡 | | |
| Q-14 | 🟡 | | |
| Q-15 | 🟡 | | |
| Q-16 | 🔴 | | |
| Q-17 | 🔴 | | |
| Q-18 | 🟢 | | |
| Q-19 | 🟡 | | |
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
| Q-33 | 🟡 | | |
| Q-34 | 🟡 | | |
| Q-35 | 🔴 | | |
| Q-36 | 🟡 | | |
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
| Q-52 | 🟡 | | |
| P-01 | — | | Approved / Rejected / Later |
| P-02 | — | | Approved / Rejected / Later |
| P-03 | — | | Approved / Rejected / Later |
| P-04 | — | | Approved / Rejected / Later |
| P-05 | — | | Approved / Rejected / Later |
| P-06 | — | | Approved / Rejected / Later |
| P-07 | — | | Approved / Rejected / Later |

For questions with subitems (Q-02, Q-07, Q-09, Q-10, Q-14, Q-17, Q-20, Q-24, Q-25, Q-27, Q-29, Q-32, Q-33, Q-35, Q-36, Q-37, Q-38, Q-39, Q-50), write each subitem's answer in the same row.

> 🟢 questions can be answered in one line: "Agree with all 🟢 recommendations".
