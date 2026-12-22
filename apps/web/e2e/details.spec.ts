import { expect, type Page } from "@playwright/test";
import { test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import {
  blankTiles,
  createScratchAsset as create,
  dashboardTotal,
  deleteAssets,
  ensureAssets,
} from "./fixtures.ts";
import { evidence, langs, useLanguage } from "./support.ts";

/** T-18 — F-07, F-11: AC-07.1, AC-11.1–11.2; DS D-05, D-08. */
test.beforeAll(ensureAssets);
test.beforeEach(({ page }) => blankTiles(page));

// Scratch assets are removed after each test so the seed counts other specs rely on stay true.
let created: string[] = [];
const createScratchAsset = async (name: string) => {
  const a = await create(name);
  created.push(a.id);
  return a;
};
test.afterEach(async () => {
  await deleteAssets(created);
  created = [];
});

async function signIn(page: Page, user: string, path: string) {
  await page.goto(`/signin?next=${encodeURIComponent(path)}`);
  await page.getByLabel(/اسم المستخدم|Username/).fill(user);
  await page.getByLabel(/كلمة المرور|Password/).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: /^(دخول|Sign in)$/ }).click();
}
const panel = (page: Page) => page.getByRole("region", { name: /تفاصيل الأصل|Asset details/ });

test("AC-11.1 / AC-11.2 details show every field; a Viewer sees no Edit or Delete", async ({
  page,
}) => {
  const a = await createScratchAsset(`تفاصيل ${Date.now()}`);
  await signIn(page, "e2e.viewer", `/assets?asset=${a.id}`);
  const p = panel(page);
  await expect(p).toContainText(String(a.number));
  await expect(p).toContainText("تفاصيل ");
  await expect(p).toContainText("مسجد");
  await expect(p).toContainText("يحتاج إلى صيانة");
  await expect(p).toContainText("ملاحظة تجريبية");
  await expect(p.getByText(/^\d{2}\/\d{2}\/\d{4}$/)).toBeVisible();
  await expect(p.getByTestId("coordinates")).toHaveText(/^\d+\.\d{6}, \d+\.\d{6}$/);
  await expect(p.getByTestId("coordinates")).toHaveAttribute("dir", "ltr");
  await expect(p.getByRole("img", { name: `صورة الأصل ${a.number}` })).toBeVisible();
  await expect(p.getByRole("button", { name: "حذف" })).toHaveCount(0);
  await p.getByRole("button", { name: "إغلاق" }).click();
  await expect(p).toBeHidden();
  await expect(page).not.toHaveURL(/asset=/);
});

test("AC-07.1 delete: confirmation names the asset; it leaves the list and map; dashboard total −1", async ({
  page,
}) => {
  const name = `حذف ${Date.now()}`;
  const a = await createScratchAsset(name);
  const before = await dashboardTotal();
  await signIn(page, "e2e.admin", `/assets?asset=${a.id}`);
  await panel(page).getByRole("button", { name: "حذف" }).click();
  const dialog = page.getByRole("dialog", { name: "حذف الأصل؟" });
  await expect(dialog).toContainText(String(a.number));
  await expect(dialog).toContainText(name);
  await dialog.getByRole("button", { name: "إلغاء" }).click();
  await expect(dialog).toBeHidden();
  await expect(panel(page)).toBeVisible();
  await panel(page).getByRole("button", { name: "حذف" }).click();
  await dialog.getByRole("button", { name: "حذف" }).click();
  await expect(page.locator("[aria-live=polite]").getByText("تم حذف الأصل")).toBeVisible();
  await expect(panel(page)).toBeHidden();
  await expect(page.locator(`[data-asset-id="${a.id}"]`)).toHaveCount(0);
  await expect(page.getByTestId("asset-list").getByText(name)).toHaveCount(0);
  expect(await dashboardTotal()).toBe(before - 1);
});

test("a deleted or unknown asset in the URL shows a not-found message", async ({ page }) => {
  await signIn(page, "e2e.viewer", "/assets?asset=00000000-0000-4000-8000-000000000000");
  await expect(panel(page)).toContainText("العنصر غير موجود أو حُذف.");
});

for (const lang of langs) {
  test(`screenshots in ${lang}: details and delete dialog`, async ({ page }, info) => {
    await useLanguage(page, lang);
    const a = await createScratchAsset(
      lang === "ar" ? `مسجد تجريبي ${Date.now() % 1000}` : `Test mosque ${Date.now() % 1000}`,
    );
    await signIn(page, "e2e.admin", `/assets?asset=${a.id}`);
    await expect(panel(page).getByRole("img")).toBeVisible();
    await evidence(page, info, "T-18", "details", lang);
    await panel(page)
      .getByRole("button", { name: lang === "ar" ? "حذف" : "Delete" })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await evidence(page, info, "T-18", "delete-dialog", lang);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: lang === "ar" ? "حذف" : "Delete" })
      .click();
    await expect(panel(page)).toBeHidden();
  });
}
