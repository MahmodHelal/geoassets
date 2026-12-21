import type { Page, TestInfo } from "@playwright/test";
import ar from "../src/shared/i18n/ar.json" with { type: "json" };
import en from "../src/shared/i18n/en.json" with { type: "json" };

export const langs = ["ar", "en"] as const;

/** Sets the stored language before the app starts (AC-13.2 key). */
export async function useLanguage(page: Page, lang: (typeof langs)[number]) {
  await page.addInitScript((l) => localStorage.setItem("ga.lang", l), lang);
}

/** Evidence for the PR: docs/04-implementation/screenshots/<task>/<name>-<lang>-<project>.png */
export async function evidence(
  page: Page,
  info: TestInfo,
  task: string,
  name: string,
  lang: string,
) {
  await page.screenshot({
    path: `../../docs/04-implementation/screenshots/${task}/${name}-${lang}-${info.project.name}.png`,
    fullPage: true,
  });
}

export type Lang = (typeof langs)[number];
const dict = { ar, en } as Record<Lang, Record<string, unknown>>;

/** The UI text for a key in a language, from the app's own dictionaries ({{x}} filled from vars). */
export function tr(lang: Lang, key: string, vars: Record<string, string | number> = {}): string {
  const value = key
    .split(".")
    .reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], dict[lang]);
  if (typeof value !== "string") throw new Error(`no text for ${lang}:${key}`);
  return value.replace(/{{(\w+)}}/g, (_, v: string) => String(vars[v] ?? ""));
}
