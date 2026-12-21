import type { Page, TestInfo } from "@playwright/test";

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
