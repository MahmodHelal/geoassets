# GeoAssets — Product Design v1 (draft for the BO's visual review)

> **Status:** Draft v1, 2026-12-15, prepared from the approved Business Analysis v1.0 (DEC-72) under DEC-73. Not approved; the BO reviews the interactive prototype visually (DEC-61). Engineering Planning may start during that review (DEC-48).
> **Rule:** this design adds no function or business rule. Every screen cites the features (`F-xx`) and rules it serves; where the design chooses something the business left open, it says so and cites the DEC that left it to design.
> **Prototype:** [`prototype/index.html`](prototype/index.html) — a single offline HTML file with synthetic data (open it in a browser; no install, no network). It is a design artifact, not production code: the real map library, basemap, fonts and component library are chosen in Engineering Planning (DEC-34, DEC-61).

## 1. Use scene and design direction

| Who | Where | What matters | Design answer |
|---|---|---|---|
| Administrator in the field | On a phone, outdoors, often in sunlight, one hand | Register or correct an asset fast; see the nearby-asset warning clearly | Light theme with high contrast; large touch targets (≥ 44 px); map-first registration with a fixed bottom action bar |
| Administrator in the office | Desktop | Manage categories and users; review and fix data | Same screens, wider layout; list beside the map |
| Viewer | Desktop or phone | Find assets, read details, see the dashboard | Read-only views; no edit controls shown, and every action is also refused by the server (BRL-01) |

**Mode:** Operate (a work tool). Familiar patterns, restrained color, one accent, density where it helps. No decorative motion: transitions only show a change of state (150–200 ms).

## 2. Design system

The prototype defines a small token-based system; the production component library (built from these tokens or a proven library styled with them) is an Engineering Planning decision (DEC-61 allows a proven system, with reasons).

### 2.1 Tokens
| Token | Value | Use |
|---|---|---|
| `--ink` | #17212b | Primary text |
| `--ink-2` | #4a5866 | Secondary text (≥ 4.5:1 on surfaces) |
| `--surface` | #ffffff | Content surface |
| `--surface-2` | #f2f5f7 | Panels, toolbars, map chrome |
| `--line` | #d5dde4 | Borders, dividers |
| `--accent` | #0f6b74 | Primary actions, selection, focus |
| `--accent-ink` | #ffffff | Text on accent |
| `--good` | #1f7a3e | Status: Good condition |
| `--maint` | #a35a00 | Status: Needs maintenance |
| `--out` | #b3261e | Status: Out of service; destructive actions; errors |
| `--warn-bg` | #fff4e0 | Warning surfaces (nearby-asset warning) |
| Radius | 8 px controls, 12 px panels | |
| Spacing | 4 · 8 · 12 · 16 · 24 · 32 px | |
| Type | One sans family with Arabic and Latin; scale 13 · 14 · 16 · 18 · 22 · 28 px (ratio ~1.2); tabular digits for numbers and dates | Font file chosen in Phase 03 (prototype uses the system font) |

### 2.2 Status vocabulary (never color alone — DEC-37, DEC-45)
| Status | Color | Map marker shape | Label |
|---|---|---|---|
| Good condition / بحالة جيدة | `--good` | Circle | Always shown in lists, details, legend |
| Needs maintenance / يحتاج إلى صيانة | `--maint` | Triangle | |
| Out of service / خارج الخدمة | `--out` | Square | |

### 2.3 Components (each with default, hover, focus, disabled, loading, error)
Button (primary, secondary, destructive, text) · text field · select · date field · file picker (photo) · search field · filter chips · status badge (shape + color + text) · map marker · map pin picker · list row · side panel / bottom sheet · inline alert (info, warning, error, success) · confirmation dialog (only for delete, the one action that needs protected focus) · toast for completed saves · skeleton rows · empty state · language switch · account menu.

### 2.4 Bilingual rules (BR-7, DEC-40, DEC-57, DEC-23)
- Arabic RTL is the default; English LTR by switch, remembered on the device. Layout mirrors with logical CSS properties; the map itself does not mirror.
- Digits are Western (0–9) in both languages; dates DD/MM/YYYY; numbers use tabular figures.
- Category names follow the interface language; asset names and notes appear as entered (mixed text is isolated so punctuation does not jump).

## 3. Information architecture

| Area | Administrator | Viewer |
|---|---|---|
| Assets (map + list + search/filters + details) | View, register, edit, delete | View |
| Dashboard | View | View |
| Categories | Manage | — (hidden) |
| Users | Manage | — (hidden) |
| Language, sign out | ✅ | ✅ |

Navigation: desktop top bar with the areas; phone bottom bar (Assets, Dashboard, and for Administrators Manage → Categories / Users). "Register asset" is the one primary action on the Assets screen for Administrators.

## 4. Screens

| ID | Screen | Features | Rules / DEC | Notes |
|---|---|---|---|---|
| D-01 | Sign in | F-01, F-13 | BRL-01, BRL-23; AC-01.1–01.6 | Username + password; language switch available before sign-in; one generic error message for wrong credentials (AC-01.4) |
| D-02 | App shell and navigation | F-01, F-13 | BRL-01 | Top bar (desktop) / bottom bar (phone); account menu with role and sign out |
| D-03 | Assets: map and list | F-08, F-09, F-10 | BRL-14, BRL-17, BRL-24; DEC-55 | **Design choice (DEC-55):** desktop shows the list beside the map; phone shows the map with a pull-up list sheet and a Map/List toggle. Both always show the same filtered set and the result count |
| D-04 | Search and filters | F-10 | BRL-24; AC-10.1–10.7 | One search field (name or number, contains); filters: category, status, registration-date from/to; active filters shown as removable chips; invalid date range shows an inline error and is not applied |
| D-05 | Asset details | F-11, F-06, F-07 | AC-11.1–11.2 | Side panel (desktop) / bottom sheet (phone): number, name, category, status badge, location, photo, notes, registration date. Edit and Delete only for Administrators |
| D-06 | Register / edit asset | F-04, F-06, F-14, F-15 | BRL-06–13, BRL-20–21 | Pick the point on the map first (tap or "Use my location", F-14), then the form: name, category, status, photo (file or camera, F-15), notes. Number and date are shown read-only on edit. Errors inline per field. Save button stays disabled while saving (no double submit, BRL-20) |
| D-07 | Nearby-asset warning | F-05 | BRL-12; AC-05.1–05.8; DEC-62 | Inline warning panel at save, listing each nearby active asset of the same category with number, name, status and distance in metres; actions "Back to edit" and "Save anyway"; no reason field |
| D-08 | Delete confirmation | F-07 | BRL-14; AC-07.1 | Dialog naming the asset number and name; destructive button |
| D-09 | Dashboard | F-12 | BRL-18; DEC-56 | Total active assets; counts by category and by status as labelled horizontal bars with the number on each; no drill-down (DEC-38) |
| D-10 | Categories | F-03 | BRL-15, BRL-16 | Table of Arabic and English names with asset count; add / rename inline; delete disabled with the reason when the category is used (including deleted assets) |
| D-11 | Users | F-02 | BRL-03–05, BRL-23 | Table: username, full name, role, active; create / edit form; activate/deactivate; reset another user's password (no password field on the Admin's own account, AC-02.3). Own role and deactivation controls are disabled with an explanation; the last active Administrator cannot be deactivated or demoted |
| D-12 | System states | all | NFR-09; DEC-41 | Location permission denied or unavailable: a message and manual placement on the map (AC-14.3). Dates shown and filtered by the Riyadh calendar day (BRL-09, BRL-24). Loading skeletons, empty states that say what to do next, save failure with "Try again" keeping the entered data, concurrent-edit notice (BRL-21; exact behaviour set in Engineering Planning), access refused |

## 5. Key flows (screens)

- **BF-01 Register (phone):** D-03 → "Register asset" → D-06 point on map (or GPS) → form → Save → [outside Kingdom: inline error on the point] → [nearby: D-07 → Back / Save anyway] → saved: toast, asset selected on the map (D-05).
- **BF-02 Edit:** D-05 → Edit → D-06 (number and date read-only) → Save → nearby check only if location or category changed (AC-05.6–05.7).
- **BF-03 Delete:** D-05 → Delete → D-08 → removed from map, list and dashboard.
- **BF-04 Delete category:** D-10 → delete disabled for used categories (reason shown) / allowed for unused.
- **BF-05 Manage account:** D-11 → edit → guarded actions disabled with reasons.
- **BF-06 Find an asset:** D-03 → D-04 search/filters → select in list or on map → D-05.

## 6. States checklist (every screen)

| State | Treatment |
|---|---|
| Loading | Skeleton rows / map placeholder; buttons show progress and are disabled |
| Empty | Explains why and offers the next action (e.g. "No assets match these filters — clear filters") |
| Error | Names the problem and the recovery; field errors next to the field; entered data kept |
| No permission | Controls not shown to Viewers; a direct attempt shows "You do not have permission" |
| Offline / save failed | "Not saved — check the connection and try again"; retry does not create a duplicate (BRL-20) |

## 7. Accessibility basics (DEC-45)
Contrast ≥ 4.5:1 for text; visible focus ring on every control; full keyboard use including the map (arrow keys move the pin, Enter places it); every field has a visible label and its error is linked to it; status never by color alone; touch targets ≥ 44 px.

## 8. Left to Engineering Planning
Map library and basemap (DEC-34), Kingdom boundary source (DEC-11), clustering at 10,000 assets (DEC-37), font files, component library, concurrent-edit behaviour (DEC-18), how GPS accuracy is obtained (DEC-32).

## 9. Traceability F → D
| Feature | Screens |
|---|---|
| F-01 | D-01, D-02 |
| F-02 | D-11 |
| F-03 | D-10 |
| F-04 | D-06, D-12 |
| F-05 | D-07 |
| F-06 | D-05, D-06 |
| F-07 | D-05, D-08 |
| F-08 | D-03 |
| F-09 | D-03 |
| F-10 | D-04 |
| F-11 | D-05 |
| F-12 | D-09 |
| F-13 | D-01, D-02 (all screens) |
| F-14 | D-06 |
| F-15 | D-06 |
