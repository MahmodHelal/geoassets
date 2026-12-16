# ADR-010 — Search: normalized search column, contains matching; Riyadh-day date filter; asset number format

> **Status:** Accepted, 2026-12-16 — approved by the BO with Engineering Planning v1 (DEC-90; item answers DEC-75–DEC-88). **Decided by:** Claude (proposal); approval: Business Owner / management.

## Context
BRL-24 / DEC-71: contains matching on name and number; Arabic search ignores diacritics and tatweel, treats أ إ آ ا and ي ى as equal; stored data and uniqueness unchanged; ة/ه studied here with examples and approved for search at word end (DEC-81). Date range inclusive in Riyadh time. BRL-17: list and map give the same result. DEC-19: number format set here.

## Decision
- **Normalization** lives once in `packages/shared/normalizeArabic.ts` and is applied (1) to the search text and (2) when an asset is saved, to fill `assets.name_search` (lower-cased, normalized copy). `name` is never changed. Steps: Unicode NFC → remove diacritics U+064B–U+065F and U+0670 → remove tatweel U+0640 → أ إ آ ٱ → ا → ى → ي → ة at the end of a word → ه (DEC-81) → lower-case Latin → collapse spaces.
- **Matching:** `name_search LIKE '%' || $q || '%'` (with `%`, `_` and `\` escaped) or `number::text LIKE '%' || $digits || '%'`. One endpoint returns the full filtered set for both the map and the list (BRL-17).
- **ة / ه (approved, DEC-81):**

| Search | Stored name | Equal ة/ه | Keep different |
|---|---|---|---|
| حديقه | حديقة | ✅ match (common typing variant) | ❌ no match |
| مدرسة | مدرسه | ✅ match | ❌ no match |
| سنة (year) | سنه | match — a rare false positive | no match |
| ة | any name with ه | many extra matches for a one-letter search | fewer |

  **Decision:** ة and ه are equal **at the end of a word only**, for search only — it catches the common typing variant, and other filters narrow the rare false positive. It is a fixed normalization step, not a switch. It is never used for category-name uniqueness (below).
- **Dates:** `registered_at` is `timestamptz` set by the database (`now()`). Filter bounds become `[from 00:00 +03:00, (to + 1 day) 00:00 +03:00)`; Riyadh has no daylight saving. Display uses `Intl.DateTimeFormat` with `Asia/Riyadh` → DD/MM/YYYY.
- **Asset number (DEC-19):** a positive whole number from a PostgreSQL sequence starting at 1, shown without padding. Sequences never reuse a number; a failed save can leave a gap, which is acceptable (unique and never reused is the rule, not "no gaps").
- **Uniqueness (unchanged, DEC-81):** search normalization is never applied here; category Arabic and English names (at most 100 characters each, DEC-87) are unique as typed, after trimming leading and trailing spaces; usernames unique ignoring case (BRL-23).

## Consequences
- Tests: "احمد"→"أحمد", "مبنى"→"مبني", "105"→1050, tatweel and diacritics; ة/ه: "حديقه" finds "حديقة" and "مدرسة" finds "مدرسه"; ه inside a word is unchanged (normalize("مهندس") = "مهندس"); categories "حديقة" and "حديقه" can both exist.
