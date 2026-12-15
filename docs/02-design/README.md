# 02-design — Product Design (draft)

Authorized by the BO on 2026-12-15 (DEC-73). Source of truth: the approved [Business Analysis v1.0](../01-business/BUSINESS_ANALYSIS_v1.md). The design adds no function and no business rule.

| File | What it is |
|---|---|
| [DESIGN_SPEC_v1.md](DESIGN_SPEC_v1.md) | Design system (tokens, status vocabulary, components, bilingual rules), screens D-01–D-12, flows BF-01–06, states, accessibility, traceability F-xx → D-xx |
| [prototype/index.html](prototype/index.html) | Interactive prototype for the BO's visual review: one offline HTML file, synthetic data, schematic map, Arabic RTL + English, desktop + phone |

**How to try the prototype:** open `prototype/index.html` in a browser (no server or internet needed). Demo accounts: `admin` / `Demo-123` (Administrator), `viewer` / `Demo-123` (Viewer); `sara.ali` is deactivated. The "Prototype panel" button simulates a failed save, a concurrent edit, and the loading state.

**What the prototype is not:** not production code and not a technology choice. The map library, basemap, real Kingdom boundary, font, storage and distance method are decided in Engineering Planning (Phase 03).

**Gate:** Approved Design — the BO's visual review (DEC-61). Engineering Planning may start during that review (DEC-48).
