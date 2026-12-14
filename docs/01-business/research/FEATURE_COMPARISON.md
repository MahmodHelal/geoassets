# GeoAssets — Feature Comparison (Phase 01, for the BO discussion)

> **Purpose:** support the current BO questions and proposals; this is not a market study. Date: 2026-12-14.
> **Scope:** 4 products chosen because they cover the closest workflows: field registration on a map (ArcGIS Field Maps, Fulcrum, QField) and a municipal asset register with condition tracking (OpenGov Cartegraph).
> **Evidence:** "Verified (Claude)" = primary source checked by Claude in [RESEARCH_NOTES.md](RESEARCH_NOTES.md) §1. "Reported (AGY)" = found by Antigravity on the vendor's own documentation on 2026-12-14 (read-only run); Claude did not open those pages again. Links in §2.
> **Reading rule:** "Not found" means we did not find it in public documentation. It does **not** mean the product lacks it. User-forum complaints describe reported experiences, not product limits.

## 1. Comparison

Legend for the last column: **Original** = in the official requirements (BR-x) · **Undefined** = required, but the rule is not defined (BO question) · **Proposed** = our proposal, needs approval · **Deferred** = suggested for later.

| Capability | ArcGIS Field Maps | Fulcrum | QField | OpenGov Cartegraph | GeoAssets status |
|---|---|---|---|---|---|
| Register an asset by placing it on a map | Verified (Claude) | Not checked | Reported (AGY) | Reported (AGY) | **Original** BR-5; method **Undefined** (Q-22) |
| Use the phone's GPS, with accuracy shown | Verified (Claude): accuracy setting warns, does not block | Not checked | Not checked | Not checked | **Proposed** P-02; tolerance **Undefined** (Q-23) |
| Warn about nearby / duplicate assets when registering | Not verified for Field Maps registration. Esri docs show related checks elsewhere: a duplicate-feature check in ArcGIS Pro data validation (matching geometry or attributes) and distance rules for Utility Network; a user forum post describes custom attribute rules (Claude) | Not found | Not found (prevents duplicate vertices only; AGY) | Duplicate detection in the import module only (AGY); not found when placing an asset on the map | **Original** BR-5; rules **Undefined** (Q-24); review screen **Proposed** P-01 |
| Condition / status of the asset | Not checked | Not checked | Custom forms (AGY) | Condition ratings, inspections (AGY) | **Original** BR-3 (3 statuses); fixed or not **Undefined** (Q-15) |
| Change history per asset | Not checked | Full version history per record, audit logs (Verified, Claude) | Change deltas via QFieldCloud (AGY) | Inspection and maintenance history (AGY) | Scope **Undefined** (Q-16); **Proposed** P-03 |
| Asset photo | Not checked | Not checked | Camera and attachments (AGY) | Mobile photo capture (AGY) | **Original** BR-3; rules **Undefined** (Q-13) |
| Import from Excel/CSV | Not checked | Not checked | Unknown (see next row; not evidence of spreadsheet import) | CSV/text import in the admin import/export module (AGY) | **Proposed** P-05, only if Q-03 shows existing data |
| Load GIS data files (GeoPackage, GeoJSON, Shapefile) | Not checked | Not checked | Project data in these formats (AGY) | Not checked | Not in scope; relevant only if Q-03/Q-04 show existing GIS data |
| Barcode / QR on assets | Conflicting evidence (see RESEARCH_NOTES §5) | Barcode/QR field (Verified, Claude) | Not checked | Not checked | **Deferred** |
| Work orders / maintenance | Not checked | Not checked | Not checked | Yes (AGY) | **Deferred** (Q-01) |
| Arabic / right-to-left interface | Not checked | Not checked | Community translations (AGY) | Not found (AGY) | **Original** BR-7 |
| Offline work | Offline areas (Verified, Claude) | Not checked | Not checked | Not checked | **Deferred** unless Q-32 requires it |

## 2. What this supports

- **Duplicate prevention as a simple built-in rule (Q-24, P-01):** in the products checked, a nearby-asset warning at the moment of registration was not found in public documentation (Fulcrum, QField, Cartegraph), and not verified for Field Maps, where the Esri evidence we have concerns other tools (ArcGIS Pro validation, Utility Network rules). Cartegraph's duplicate check, as reported by AGY, belongs to its import module, not to placing an asset on the map. This is business reasoning from that evidence and from BR-5, not proof that no product offers it.
- **Change history (Q-16, P-03):** found in 3 of the 4 products (Fulcrum verified by Claude; QField and Cartegraph reported by AGY; not checked for Field Maps). Whether GeoAssets needs it is still the BO's decision.
- **Arabic/RTL (BR-7):** not confirmed in the international products checked; it is an original requirement, not a differentiator we can claim.
- **Maintenance and offline:** offered by larger products; kept out of the first version unless the BO asks (Q-01, Q-32), in line with "a simple system" (BR-1).

## 3. Sources

- Claude-verified sources: [RESEARCH_NOTES.md](RESEARCH_NOTES.md) §1.
- AGY-reported vendor pages: QField [digitize](https://docs.qfield.org/how-to/data-collection/digitize/), [pictures](https://docs.qfield.org/how-to/project-setup/pictures/), [QFieldCloud](https://docs.qfield.org/get-started/qfieldcloud/get-started/), [translations](https://docs.qfield.org/reference/translation/); OpenGov [asset management](https://opengov.com/product/asset-management/), [import/export](https://help.opengov.com/Themed/Asset-Management/Cartegraph-Asset-Management-Admin/Administration/Import-Export).
- Other products checked by AGY but left out to keep this short: GIS Cloud, MRF, Trimble Cityworks (now Trimble Unity Maintain), Cloudpermit, gWorks. Results in RESEARCH_NOTES.md §5.
