import { expect, test } from "vitest";
import * as shared from "../src/index.js";

test("PS §5.1 roles and statuses use the exact wire values", () => {
  expect(shared.roles).toEqual(["admin", "viewer"]);
  expect(shared.assetStatuses).toEqual(["good", "needs_maintenance", "out_of_service"]);
});

test("BRL-08 the photo limit is 5242880 bytes", () => {
  expect(shared.MAX_PHOTO_BYTES).toBe(5242880);
});

test("PS §5.2 and §5.3 expose every named API error code", () => {
  expect([...shared.errorCodes].sort()).toEqual([
    "account_inactive",
    "asset_deleted", // FD F-04: replay of a deleted asset's key → 410
    "category_in_use",
    "forbidden",
    "invalid_credentials",
    "invalid_date_range",
    "last_admin",
    "location_incomplete",
    "name_ar_taken",
    "name_en_taken",
    "nearby_assets",
    "outside_boundary",
    "photo_conflict",
    "photo_too_large",
    "photo_type",
    "self_change_forbidden",
    "too_many_attempts",
    "unauthenticated",
    "username_taken",
    "validation",
    "version_conflict",
  ]);
});

test("BRL-24 search folds alef variants, maqsura, tatweel and diacritics", () => {
  expect(shared.normalizeArabic("أحمد")).toBe("احمد");
  expect(shared.normalizeArabic("أ إ آ ٱ ا")).toBe("ا ا ا ا ا");
  expect(shared.normalizeArabic("مبنى")).toBe("مبني");
  expect(shared.normalizeArabic("مـدرسة")).toBe("مدرسه");
  expect(shared.normalizeArabic("مَدْرَسَة")).toBe("مدرسه");
  expect(shared.normalizeArabic("ب\u064b\u065f\u0670")).toBe("ب");
});

test("DEC-81 search folds ة at word ends only and preserves internal ه", () => {
  expect(shared.normalizeArabic("حديقة")).toBe(shared.normalizeArabic("حديقه"));
  expect(shared.normalizeArabic("مدرسة")).toBe(shared.normalizeArabic("مدرسه"));
  expect(shared.normalizeArabic("حديقة، مدرسة في مهندس")).toBe("حديقه، مدرسه في مهندس");
  expect(shared.normalizeArabic("ةب مهندس")).toBe("ةب مهندس");
});

test("ADR-010 search applies NFC before removing marks, lowercases Latin and collapses spaces", () => {
  expect(shared.normalizeArabic("و\u0654   CAFE\u0301   105")).toBe("ؤ café 105");
  expect(shared.normalizeArabic("مَدْرَسَةـ   ABC")).toBe("مدرسه abc");
});
