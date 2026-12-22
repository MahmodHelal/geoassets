import { expect, test } from "vitest";
import { createI18n } from "../../src/shared/i18n/index.ts";

/** B-27 — the result count follows the plural rules of each language. */
test("B-27 the Arabic result count uses the right plural form", () => {
  const i18n = createI18n("ar");
  const n = (count: number) => i18n.t("assets.results", { count });
  expect([0, 1, 2, 3, 10, 11, 99, 100, 10000].map(n)).toEqual([
    "0 أصل",
    "أصل واحد",
    "أصلان",
    "3 أصول",
    "10 أصول",
    "11 أصلًا",
    "99 أصلًا",
    "100 أصل",
    "10000 أصل",
  ]);
});
