import { expect, type Page } from "@playwright/test";
import { test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import {
  adminApi,
  blankTiles,
  createScratchAsset,
  createScratchCategory,
  deleteAssets,
  deleteCategories,
  ensureAssets,
} from "./fixtures.ts";
import { evidence, langs, useLanguage } from "./support.ts";

/** T-22 — F-03: AC-03.1–03.7, BRL-15, BRL-16; DS D-10. */
test.beforeAll(ensureAssets);

let cats: string[] = [];
let assets: string[] = [];
test.afterEach(async () => {
  await deleteAssets(assets);
  await deleteCategories(cats);
  cats = [];
  assets = [];
});

async function signIn(page: Page, user = "e2e.admin", next = "/categories") {
  await blankTiles(page);
  await page.goto(`/signin?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/اسم المستخدم|Username/).fill(user);
  await page.getByLabel(/كلمة المرور|Password/).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: /^(دخول|Sign in)$/ }).click();
}
const row = (page: Page, text: string) => page.getByRole("row").filter({ hasText: text });
const arName = (page: Page) => page.getByLabel("الاسم العربي");
const enName = (page: Page) => page.getByLabel("الاسم الإنجليزي");
const save = (page: Page) => page.getByRole("button", { name: "حفظ", exact: true });

async function idOf(nameEn: string) {
  const api = await adminApi();
  try {
    const list = (await (await api.get("/api/categories")).json()) as {
      id: string;
      nameEn: string;
    }[];
    return list.find((c) => c.nameEn === nameEn)?.id;
  } finally {
    await api.dispose();
  }
}

// Screenshots first, before other tests add scratch categories.
for (const lang of langs) {
  test(`screenshots in ${lang}`, async ({ page }, info) => {
    await useLanguage(page, lang);
    await signIn(page);
    await expect(row(page, "Park")).toBeVisible();
    await evidence(page, info, "T-22", "categories", lang);
    await page.getByLabel(/الاسم العربي|Arabic name/).fill("حديقة");
    await page.getByLabel(/الاسم الإنجليزي|English name/).fill("Park");
    await page.getByRole("button", { name: /^(حفظ|Save)$/ }).click();
    await expect(page.getByLabel(/الاسم العربي|Arabic name/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await evidence(page, info, "T-22", "categories-duplicate", lang);
  });
}

test("table lists every category with both names and its active asset count", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "التصنيفات" })).toBeVisible();
  await expect(row(page, "Park")).toContainText("حديقة");
  await expect(row(page, "Park").getByRole("cell").nth(2)).toHaveText("4");
  await expect(row(page, "Mosque").getByRole("cell").nth(2)).toHaveText("0");
});

test("AC-03.1 add: saved, listed, and offered in the asset filters in the UI language", async ({
  page,
}) => {
  const n = Date.now();
  await signIn(page);
  await arName(page).fill(`  مكتبة ${n} `);
  await enName(page).fill(`Library ${n}`);
  await save(page).click();
  await expect(page.locator("[aria-live=polite]").getByText("تم حفظ التصنيف")).toBeVisible();
  await expect(row(page, `Library ${n}`)).toContainText(`مكتبة ${n}`);
  cats.push((await idOf(`Library ${n}`))!);
  await expect(arName(page)).toHaveValue("");
  await page.getByRole("link", { name: "الأصول" }).click();
  await page.getByRole("button", { name: "الفلاتر" }).click();
  await expect(
    page.getByLabel("التصنيف", { exact: true }).locator("option", { hasText: `مكتبة ${n}` }),
  ).toHaveCount(1);
});

test("AC-03.2 both names required: nothing saved, errors on the fields, focus on the first", async ({
  page,
}) => {
  await signIn(page);
  await enName(page).fill("Only English");
  await save(page).click();
  await expect(arName(page)).toHaveAttribute("aria-invalid", "true");
  await expect(arName(page)).toBeFocused();
  await expect(page.getByText("هذا الحقل مطلوب.")).toBeVisible();
  await expect(row(page, "Only English")).toHaveCount(0);
  expect(await idOf("Only English")).toBeUndefined();
});

test("AC-03.3 duplicate Arabic or English name: refused and the field named (add and rename)", async ({
  page,
}) => {
  const c = await createScratchCategory("dup");
  cats.push(c.id);
  await signIn(page);
  await arName(page).fill("حديقة");
  await enName(page).fill(`Unique ${Date.now()}`);
  await save(page).click();
  await expect(arName(page)).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("يوجد تصنيف بالاسم العربي نفسه.")).toBeVisible();

  await row(page, c.nameEn).getByRole("button", { name: "تعديل" }).click();
  await expect(arName(page)).toHaveValue(c.nameAr);
  await enName(page).fill("School");
  await save(page).click();
  await expect(enName(page)).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("يوجد تصنيف بالاسم الإنجليزي نفسه.")).toBeVisible();
  await expect(row(page, c.nameEn)).toHaveCount(1);
});

test("AC-03.6 rename: the asset shows the new name, its number unchanged", async ({ page }) => {
  const c = await createScratchCategory("ren");
  cats.push(c.id);
  const a = await createScratchAsset(`أصل تصنيف ${Date.now()}`, c.id);
  assets.push(a.id);
  await signIn(page);
  await row(page, c.nameEn).getByRole("button", { name: "تعديل" }).click();
  const newAr = `${c.nameAr} معدّل`;
  await arName(page).fill(newAr);
  await save(page).click();
  await expect(page.locator("[aria-live=polite]").getByText("تم حفظ التصنيف")).toBeVisible();
  await expect(row(page, c.nameEn)).toContainText(newAr);
  await page.goto(`/assets?asset=${a.id}`);
  const details = page.getByRole("region", { name: "تفاصيل الأصل" });
  await expect(details).toContainText(newAr);
  await expect(details).toContainText(String(a.number));
});

test("AC-03.4 / AC-03.5 used category (also by a deleted asset): delete disabled with the reason; unused: deleted", async ({
  page,
}) => {
  const used = await createScratchCategory("used");
  const unused = await createScratchCategory("free");
  cats.push(used.id, unused.id);
  const a = await createScratchAsset(`أصل محذوف ${Date.now()}`, used.id);
  await deleteAssets([a.id]); // only a deleted asset now uses it (BRL-16)
  await signIn(page);
  await expect(row(page, "Park").getByRole("button", { name: "حذف" })).toBeDisabled();
  await expect(row(page, "Park")).toContainText("مرتبط بأصول — لا يمكن حذفه.");
  await expect(row(page, used.nameEn).getByRole("button", { name: "حذف" })).toBeDisabled();
  await expect(row(page, used.nameEn).getByRole("cell").nth(2)).toHaveText("0");

  await row(page, unused.nameEn).getByRole("button", { name: "حذف" }).click();
  await expect(page.locator("[aria-live=polite]").getByText("تم حذف التصنيف")).toBeVisible();
  await expect(row(page, unused.nameEn)).toHaveCount(0);
  expect(await idOf(unused.nameEn)).toBeUndefined();
});

test("concurrent rename: conflict notice keeps the input; saving again after seeing current data works", async ({
  page,
}) => {
  const c = await createScratchCategory("conf");
  cats.push(c.id);
  await signIn(page);
  await row(page, c.nameEn).getByRole("button", { name: "تعديل" }).click();
  const api = await adminApi();
  await api.patch(`/api/categories/${c.id}`, {
    data: { nameAr: c.nameAr, nameEn: `${c.nameEn} other`, version: c.version },
  });
  await api.dispose();
  const mine = `${c.nameAr} مني`;
  await arName(page).fill(mine);
  await save(page).click();
  await expect(page.getByRole("alert")).toContainText("عدّل مستخدم آخر هذه البيانات");
  await expect(arName(page)).toHaveValue(mine);
  await expect(row(page, `${c.nameEn} other`)).toHaveCount(1); // the table shows the current data
  await save(page).click();
  await expect(page.locator("[aria-live=polite]").getByText("تم حفظ التصنيف")).toBeVisible();
  // The form's own names are applied as a whole, so the English name is the one in the form.
  await expect(row(page, c.nameAr + " مني")).toContainText(c.nameEn);
  await expect(row(page, `${c.nameEn} other`)).toHaveCount(0);
});

test("AC-03.7 Viewer: no Categories link and the screen refuses", async ({ page }) => {
  await signIn(page, "e2e.viewer");
  await expect(page.getByText("ليست لديك صلاحية لهذا الإجراء.")).toBeVisible();
  await expect(page.getByRole("link", { name: "التصنيفات" })).toHaveCount(0);
  await expect(arName(page)).toHaveCount(0);
});
