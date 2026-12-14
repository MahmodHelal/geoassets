# GeoAssets — Research Notes (Phase 01)

> Purpose: evidence behind `BO_QUESTIONS_v1.md`. Date: 2026-12-14. Sources are a mix of primary (vendor docs, GEOSA, EPSG) and secondary (law-firm and vendor blogs); each finding below is tagged with its source type.
> Inputs: ChatGPT competitor research (provided by the Human Owner, 2026-12-14) + Claude's own verification searches.

## 1. Verification of ChatGPT's research

| Claim | Status | Notes |
|---|---|---|
| ArcGIS Field Maps: GPS accuracy thresholds, high-accuracy receivers, offline areas | ✅ Verified (primary: Esri docs) | Accuracy is configured per project; the accuracy setting **warns, it does not block** (Esri Community). [configure](https://doc.esri.com/en/arcgis-field-maps/latest/use-maps/configure-field-maps.html) · [high accuracy](https://doc.esri.com/en/arcgis-field-maps/latest/prepare-maps/high-accuracy-data-collection.html) |
| Field Maps "reads QR codes" | ⚠️ Superseded: now unresolved, see §5 | In the docs found, QR/barcode is for the **portal URL** at sign-in, not asset tagging. |
| Fulcrum: record history, QR/barcode fields, validation | ✅ Verified (primary: Fulcrum) | Full version history per record; barcode/QR field; audit logs. [history](https://www.fulcrumapp.com/blog/data-history-and-versioning/) · [barcode](https://help.fulcrumapp.com/field-types/how-do-i-scan-barcodes-or-qr-codes) · [audit](https://www.fulcrumapp.com/blog/security-audit-logs) |
| Esri users struggle to prevent duplicates; needs custom rules | ⚠️ Superseded: narrowed in §5 (not a verified Field Maps limitation) | Duplicate checks need attribute rules or the Data Reviewer licence; constraint rules sometimes misbehave. Supports making duplicate detection a first-class, simple feature. [community](https://community.esri.com/t5/attribute-rules-questions/validation-rule-to-flag-duplicate-values/m-p/1088150) · [duplicate feature](https://doc.esri.com/en/arcgis-pro/latest/help/data/validating-data/duplicate-feature.html) · [distance rules](https://www.esri.com/arcgis-blog/products/utility-network/arcade/distance-constraint-rules) |
| "CivicAssets — Civicade" (spreadsheet import with review) | ❌ Not verifiable | Two searches found no such product. **Do not cite it to the BO.** The import idea itself stands on its own (common in municipal inventory tools, e.g. Citywide Assets lists import/export). |
| GIS Cloud, QField, MRF, OpenGov Cartegraph, Trimble Cityworks, Cloudpermit, gWorks, the Alpine Energy case study, FHWA study | ⏳ Not re-verified | Plausible, but not checked in this pass. Verify before quoting specific claims. |
| Feature Coverage Matrix (section 4 of the GPT output) | ❌ Unusable as pasted | The ✓/✗ marks were lost in the copy, so every cell is empty. Rebuild it only if needed. |
| 15 proposals + "Data Quality Center" | ⚠️ Scope risk | Too many for a small system with roughly 2 days of build time after the spec review. "Data Quality Center" is GPT's own invention, not a market finding. Trimmed to 7 proposals (P-01..P-07); the rest are listed as deferred. |

## 2. Saudi-specific findings (missed or thin in the GPT output)

| Topic | Finding | Source type | Used in |
|---|---|---|---|
| National coordinate frame | **KSA-GRF17** is the national geodetic reference frame (GEOSA, based on ITRF2014 epoch 2017.0, KSA-CORS network). | Primary: [GEOSA](https://www.geosa.gov.sa/en/About/Pages/Geodesy.aspx), [EPSG](https://epsg.io/10775) | Q-23, Q-26 |
| Hosting / data residency | Saudi cloud rules restrict processing **government** data on servers outside the Kingdom. PDPL cross-border transfers are allowed under conditions (2024 Transfer Regulation). NCA ECC/CCC apply. | Secondary: [Chambers 2026](https://practiceguides.chambers.com/practice-guides/data-protection-privacy-2026/saudi-arabia), [King & Spalding](https://www.kslaw.com/insights/articles/international-personal-data-transfers-under-saudi-arabias-data-protection-law) | Q-35 |
| Data classification | NDMO levels: Top Secret / Secret / Restricted / Public, assigned by impact. Infrastructure location data **may** be sensitive; the official text was not retrieved. | Secondary: [Fortra](https://www.fortra.com/blog/understanding-NDMO-standards), [IAU policy](https://www.iau.edu.sa/sites/default/files/resources/dict.i.06-21.cs_.e.v2.0_data_classification_policy.pdf) | Q-37 |
| Accessibility | DGA baseline most often reported as **WCAG 2.1 AA** (some agencies target AAA). | Secondary: [Deque](https://www.deque.com/accessibility-compliance/mena/saudi-arabia/), agency policies ([GACA](https://gaca.gov.sa/en/accessibility-policy)) | Q-36 |
| National SSO | **Nafath** is the national SSO; integration goes through approved channels (SDAIA/NIC). Not practical for v1. | Secondary: [Wikipedia](https://en.wikipedia.org/wiki/Unified_national_access), [OECD OPSI](https://oecd-opsi.org/wp-content/uploads/2024/01/Nafath-App-1-2024-1.pdf) | Q-06 |
| Arabic search | Arabic spelling variants (أ/إ/ا، ة/ه، ى/ي) need normalized search. | Domain knowledge | Q-27 |
| Dates | Hijri / Gregorian display preference. | Domain knowledge | Q-14 |

## 3. Gaps found from the BR text itself (missing from the GPT inquiry list)

- **Who registers assets (Q-05):** the BR lets only the Admin add assets. If field surveyors register them, either they are Admins (who can also delete everything) or a third role is needed. This is a real conflict between the text and a likely workflow.
- **Viewer and the dashboard (Q-08):** the Admin gets "all data **and indicators**"; the Viewer's list does not mention indicators.
- **User / account management (Q-06, Q-09):** not mentioned at all in the BR, yet it is needed for "user permissions".
- **Mandatory fields, asset number, registration date semantics, deletion (Q-10, Q-11, Q-14, Q-17).**
- **"Track their condition" (Q-16):** ambiguous between "current status" and "status history".
- **Bilingual data vs bilingual UI (Q-12).**
- **Delivery meta (Q-38–Q-41):** deadline, approval channel, sample data, acceptance method.

## 4. Open research items (if time allows)

- Retrieve primary texts: DGA accessibility guideline, NCA Cloud Cybersecurity Controls (CCC), NDMO classification policy.
- Saudi municipal or asset-register references (Balady GIS, GEOSA national geospatial platform) for terminology and categories.

## 5. Corrections and re-verification — 2026-12-14 (appended; the sections above are kept as written)

Antigravity re-checked §1's "Not re-verified" row and §4 in a read-only run (skills: competitor-analysis + research). Claude reviewed its report and re-checked the claims marked "Claude: confirmed". The others are AGY-reported: Claude's own fetch could not open those pages (403 on DGA, a gateway block on the SDAIA PDF, an error page on NCA, a 404 on the Esri redirect), so they are **not** treated as verified.

| Item | Earlier text | Current finding | Status |
|---|---|---|---|
| KSA-GRF17 EPSG code (§2) | Linked to epsg.io/10775 | EPSG:10775 is a transformation (KSA-GRF17 to KSA-VRF14 height). The KSA-GRF17 geographic 2D CRS is **EPSG:9333** | **Correction. Claude: confirmed** (epsg.io/9333, epsg.io/10775) |
| Field Maps QR (§1) | "Partly wrong: QR is for the portal URL" | AGY reports Field Maps smart forms have a barcode scanner input for asset attributes | **Unresolved:** AGY-reported; the Esri page did not open for Claude. Do not cite either way |
| Accessibility (§2) | DGA baseline "WCAG 2.1 AA" (secondary) | AGY reports the current DGA Digital Accessibility Policy names **WCAG 2.2 AA** | AGY-reported; not confirmed by Claude. Q-36 asks the BO what applies |
| Hosting (§2) | "NCA ECC/CCC apply" for residency | AGY reports CCC-2:2024 replaced CCC-1:2020 and that residency now rests mainly on SDAIA/NDMO and sector rules | AGY-reported; not confirmed by Claude. Q-35 asks the BO which policies apply; no legal claim is made |
| Data classification (§2) | "Official text not retrieved" | AGY reports the NDMO policy (2020) defines Top Secret / Secret / Restricted / Public, ties harm to national infrastructure to Secret or higher, and treats unclassified data as Restricted until reviewed | AGY-reported; not confirmed by Claude. Q-37 asks the BO to classify |
| GIS Cloud, QField, MRF, OpenGov Cartegraph, Trimble Cityworks, Cloudpermit, gWorks | Not re-verified | All exist (AGY). No spatial nearby-asset warning at registration was found in their public docs; Arabic/RTL interface not found except QField community translations | AGY-reported; used only as "Reported (AGY)" in [FEATURE_COMPARISON.md](FEATURE_COMPARISON.md) |
| Alpine Energy case study; FHWA study | Not re-verified | Exist (Fulcrum case study; FHWA-IF-08-018). Not used in the BO package | AGY-reported |
| Balady / GEOSA references (§4) | Open | Balady Atlas and the GEOSA national geospatial platform exist; layer schemas need a login | AGY-reported; may help with category names later (Q-20) |
| Esri duplicates (§1) | "Verified: duplicate checks need attribute rules or the Data Reviewer licence" | The cited Esri pages cover a duplicate-feature check in ArcGIS Pro validation (geometry/attribute matching) and Utility Network distance rules; the forum post is a user report. None shows how a nearby-asset warning works during Field Maps registration | **Narrowed (Codex re-review, accepted by Claude, 2026-12-14).** Not cited as a Field Maps limitation |
