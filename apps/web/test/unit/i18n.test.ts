import { errorCodes } from "@geoassets/shared";
import { expect, test } from "vitest";
import ar from "../../src/shared/i18n/ar.json";
import en from "../../src/shared/i18n/en.json";
import { applyLang, createI18n, LANG_KEY, readLang } from "../../src/shared/i18n/index.ts";

/** T-15 — F-13: AC-13.1, AC-13.2 (PS §8). */
const memoryStorage = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};
const fakeDocument = () => ({ documentElement: { lang: "", dir: "" } });

test("AC-13.1 Arabic RTL by default", () => {
  const doc = fakeDocument();
  const lang = readLang(memoryStorage());
  expect(lang).toBe("ar");
  const i18n = createI18n(lang);
  applyLang(i18n, lang, undefined, doc);
  expect(doc.documentElement).toEqual({ lang: "ar", dir: "rtl" });
  expect(i18n.t("auth.signIn")).toBe("دخول");
});

test("AC-13.2 the switch persists on the device and sets lang and dir together", () => {
  const storage = memoryStorage();
  const doc = fakeDocument();
  const i18n = createI18n(readLang(storage));
  applyLang(i18n, "en", storage, doc);
  expect(storage.getItem(LANG_KEY)).toBe("en");
  expect(doc.documentElement).toEqual({ lang: "en", dir: "ltr" });
  expect(i18n.t("auth.signIn")).toBe("Sign in");
  expect(readLang(storage)).toBe("en"); // after a reload
});

test("an unknown stored value falls back to Arabic", () => {
  const storage = memoryStorage();
  storage.setItem(LANG_KEY, "fr");
  expect(readLang(storage)).toBe("ar");
});

const keys = (o: object, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === "object" ? keys(v as object, `${p}${k}.`) : [`${p}${k}`],
  );

// Plural forms differ by language (Arabic has six), so they are compared by their base key.
const base = (o: object) =>
  [...new Set(keys(o).map((k) => k.replace(/_(zero|one|two|few|many|other)$/, "")))].sort();

test("both languages have the same keys", () => {
  expect(base(ar)).toEqual(base(en));
});

test("PS §8 every API error code has a message in both languages", () => {
  for (const code of errorCodes) {
    expect(keys(ar), code).toContain(`errors.${code}`);
  }
});
