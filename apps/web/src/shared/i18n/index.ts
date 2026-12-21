import i18next, { type i18n as I18n } from "i18next";
import ar from "./ar.json";
import en from "./en.json";

/** PS §8 / AC-13.1–13.2: Arabic RTL by default; the choice is kept on the device. */
export const LANG_KEY = "ga.lang";
export const languages = ["ar", "en"] as const;
export type Lang = (typeof languages)[number];

type ReadStorage = { getItem(key: string): string | null };
type WriteStorage = { setItem(key: string, value: string): void };
type DocLike = { documentElement: { lang: string; dir: string } };

export function readLang(storage: ReadStorage | undefined): Lang {
  const stored = storage?.getItem(LANG_KEY);
  return stored === "en" ? "en" : "ar";
}

export function createI18n(lang: Lang): I18n {
  const instance = i18next.createInstance();
  void instance.init({
    lng: lang,
    fallbackLng: false,
    resources: { ar: { translation: ar }, en: { translation: en } },
    interpolation: { escapeValue: false }, // React escapes
    initAsync: false,
    returnNull: false,
  });
  return instance;
}

/** `<html lang dir>` and the stored choice change together. */
export function applyLang(
  i18n: I18n,
  lang: Lang,
  storage: WriteStorage | undefined,
  doc: DocLike | undefined,
) {
  storage?.setItem(LANG_KEY, lang);
  void i18n.changeLanguage(lang);
  if (doc) {
    doc.documentElement.lang = lang;
    doc.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }
}
