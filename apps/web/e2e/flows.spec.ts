import { expect, type Page } from "@playwright/test";
import { test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import {
  adminApi,
  createScratchAsset,
  createScratchCategory,
  createScratchUser,
  deleteAssets,
  deleteCategories,
  ensureAssets,
} from "./fixtures.ts";
import { langs, tr, useLanguage, type Lang } from "./support.ts";

/**
 * T-25 — the six business flows BF-01–BF-06 (DS §5) in Arabic and English, on the phone and the
 * desktop projects. Screen-by-screen acceptance tests stay in the other spec files.
 */
test.beforeAll(ensureAssets);

let assets: string[] = [];
let cats: string[] = [];
test.afterEach(async () => {
  await deleteAssets(assets);
  await deleteCategories(cats);
  assets = [];
  cats = [];
});

async function signIn(page: Page, lang: Lang, next: string) {
  await page.goto(`/signin?next=${encodeURIComponent(next)}`);
  await page.getByLabel(tr(lang, "auth.username")).fill("e2e.admin");
  await page.getByLabel(tr(lang, "auth.password")).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: tr(lang, "auth.signIn"), exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1 }).or(page.getByTestId("result-count")).first(),
  ).toBeVisible();
}
const toast = (page: Page, text: string) => page.locator("[aria-live=polite]").getByText(text);
const details = (page: Page, lang: Lang) =>
  page.getByRole("region", { name: tr(lang, "details.title") });
async function idsNamed(name: string) {
  const api = await adminApi();
  try {
    const body = (await (await api.get(`/api/assets?q=${encodeURIComponent(name)}`)).json()) as {
      items: { id: string; name: string }[];
    };
    return body.items.filter((a) => a.name === name).map((a) => a.id);
  } finally {
    await api.dispose();
  }
}

for (const lang of langs) {
  test.describe(`flows in ${lang}`, () => {
    test.beforeEach(({ page }) => useLanguage(page, lang));

    test("BF-01 register: point on the map → fields → Save → toast, asset selected", async ({
      page,
    }) => {
      const name = `BF-01 ${lang} ${Date.now()}`;
      await signIn(page, lang, "/assets");
      await page.getByRole("button", { name: tr(lang, "form.register") }).click();
      const form = page.getByRole("region", { name: tr(lang, "form.newAsset") });
      // The map has the focus when the form opens (point first, DS §7); Enter places the point
      // at its centre. A click could land on a cluster, which zooms instead.
      await expect(page.locator(".leaflet-container")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(form.getByTestId("point")).toHaveText(/^\d+\.\d{6}, \d+\.\d{6}$/);
      await form.getByLabel(tr(lang, "details.name")).fill(name);
      await form
        .getByLabel(tr(lang, "details.category"))
        .selectOption({ label: lang === "ar" ? "مسجد" : "Mosque" });
      await form
        .getByLabel(tr(lang, "details.status"))
        .selectOption({ label: tr(lang, "status.good") });
      await form.getByRole("button", { name: tr(lang, "common.save"), exact: true }).click();
      await expect(toast(page, tr(lang, "form.saved"))).toBeVisible();
      await expect(details(page, lang)).toContainText(name);
      assets.push(...(await idsNamed(name)));
      expect(assets).toHaveLength(1);
    });

    test("BF-02 edit: details → Edit → change the status → saved", async ({ page }) => {
      const a = await createScratchAsset(`BF-02 ${lang} ${Date.now()}`);
      assets.push(a.id);
      await signIn(page, lang, `/assets?asset=${a.id}`);
      await details(page, lang)
        .getByRole("button", { name: tr(lang, "common.edit") })
        .click();
      const form = page.getByRole("region", { name: tr(lang, "form.editAsset") });
      await expect(form.getByLabel(tr(lang, "details.name"))).not.toHaveValue("");
      await form
        .getByLabel(tr(lang, "details.status"))
        .selectOption({ label: tr(lang, "status.out_of_service") });
      await form.getByRole("button", { name: tr(lang, "common.save"), exact: true }).click();
      await expect(toast(page, tr(lang, "form.saved"))).toBeVisible();
      await expect(details(page, lang)).toContainText(tr(lang, "status.out_of_service"));
    });

    test("BF-03 delete: details → Delete → confirm → gone", async ({ page }) => {
      const name = `BF-03 ${lang} ${Date.now()}`;
      const a = await createScratchAsset(name);
      assets.push(a.id);
      await signIn(page, lang, `/assets?asset=${a.id}`);
      await details(page, lang)
        .getByRole("button", { name: tr(lang, "common.delete") })
        .click();
      const dialog = page.getByRole("dialog", { name: tr(lang, "details.delTitle") });
      await dialog.getByRole("button", { name: tr(lang, "common.delete") }).click();
      await expect(toast(page, tr(lang, "details.deleted"))).toBeVisible();
      await expect(details(page, lang)).toBeHidden();
      expect(await idsNamed(name)).toHaveLength(0);
    });

    test("BF-04 delete category: used → disabled with the reason; unused → deleted", async ({
      page,
    }) => {
      const c = await createScratchCategory(`bf4${lang}`);
      cats.push(c.id);
      await signIn(page, lang, "/categories");
      const park = page.getByRole("row").filter({ hasText: "Park" });
      await expect(park.getByRole("button", { name: tr(lang, "common.delete") })).toBeDisabled();
      await expect(park).toContainText(tr(lang, "categories.inUse"));
      const row = page.getByRole("row").filter({ hasText: c.nameEn });
      await row.getByRole("button", { name: tr(lang, "common.delete") }).click();
      await expect(toast(page, tr(lang, "categories.deleted"))).toBeVisible();
      await expect(row).toHaveCount(0);
    });

    test("BF-05 manage account: edit another user; own guarded actions disabled with the reason", async ({
      page,
    }) => {
      const u = await createScratchUser();
      await signIn(page, lang, "/users");
      const own = page.getByRole("row").filter({ hasText: "e2e.admin" });
      await expect(own.getByRole("button", { name: tr(lang, "users.deactivate") })).toBeDisabled();
      await expect(own).toContainText(tr(lang, "users.selfLock"));
      await page
        .getByRole("row")
        .filter({ hasText: u.username })
        .getByRole("button", { name: tr(lang, "common.edit") })
        .click();
      await page.getByLabel(tr(lang, "users.fullName")).fill(`${u.fullName} BF-05`);
      await page.getByRole("button", { name: tr(lang, "common.save"), exact: true }).click();
      await expect(toast(page, tr(lang, "users.saved"))).toBeVisible();
      await expect(page.getByRole("row").filter({ hasText: u.username })).toContainText("BF-05");
    });

    test("BF-06 find an asset: search → select in the list → details", async ({ page }, info) => {
      await signIn(page, lang, "/assets");
      await page.getByRole("searchbox", { name: tr(lang, "assets.search") }).fill("الملز");
      await expect(page.getByTestId("result-count")).toHaveText(
        tr(lang, "assets.results_one", { count: 1 }),
      );
      if (info.project.name === "phone")
        await page.getByRole("button", { name: tr(lang, "assets.list") }).click();
      await page.getByTestId("asset-list").getByRole("option", { name: /الملز/ }).click();
      await expect(details(page, lang)).toContainText("حديقة الملز");
    });
  });
}
