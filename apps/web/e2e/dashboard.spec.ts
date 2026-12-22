import { expect, type Page } from "@playwright/test";
import { test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import { adminApi, createScratchAsset, deleteAssets, ensureAssets } from "./fixtures.ts";
import { evidence, langs, useLanguage } from "./support.ts";

/** T-21 — F-12: AC-12.1–12.3, BRL-18; DS D-09. */
type Dashboard = {
  total: number;
  byCategory: { categoryId: string; count: number }[];
  byStatus: { status: string; count: number }[];
};
test.beforeAll(ensureAssets);

let created: string[] = [];
test.afterEach(async () => {
  await deleteAssets(created);
  created = [];
});

async function fromApi() {
  const api = await adminApi();
  try {
    const d = (await (await api.get("/api/dashboard")).json()) as Dashboard;
    const cats = (await (await api.get("/api/categories")).json()) as {
      id: string;
      nameAr: string;
      nameEn: string;
    }[];
    return { d, cats };
  } finally {
    await api.dispose();
  }
}

async function signIn(page: Page, user = "e2e.viewer") {
  await page.goto("/signin?next=%2Fdashboard");
  await page.getByLabel(/اسم المستخدم|Username/).fill(user);
  await page.getByLabel(/كلمة المرور|Password/).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: /^(دخول|Sign in)$/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}
const bar = (page: Page, label: string) => page.getByRole("listitem").filter({ hasText: label });

test("AC-12.1 / AC-12.2 total, every category and every status match the API (zeros shown)", async ({
  page,
}) => {
  const { d, cats } = await fromApi();
  await signIn(page);
  await expect(page.getByTestId("dashboard-total")).toHaveText(String(d.total));
  for (const c of cats) {
    const count = d.byCategory.find((x) => x.categoryId === c.id)!.count;
    await expect(bar(page, c.nameAr)).toContainText(String(count));
  }
  const statusAr: Record<string, string> = {
    good: "بحالة جيدة",
    needs_maintenance: "يحتاج إلى صيانة",
    out_of_service: "خارج الخدمة",
  };
  for (const s of d.byStatus)
    await expect(bar(page, statusAr[s.status]!)).toContainText(String(s.count));
});

test("AC-12.3 numbers change after an asset is registered", async ({ page }) => {
  await signIn(page);
  const before = Number(await page.getByTestId("dashboard-total").textContent());
  const mosqueBefore = await bar(page, "مسجد").getByTestId("bar-count").textContent();
  created.push((await createScratchAsset(`لوحة ${Date.now()}`)).id);
  await page.getByRole("link", { name: "الأصول" }).click();
  await page.getByRole("link", { name: "لوحة المؤشرات" }).click();
  await expect(page.getByTestId("dashboard-total")).toHaveText(String(before + 1));
  await expect(bar(page, "مسجد").getByTestId("bar-count")).toHaveText(
    String(Number(mosqueBefore) + 1),
  );
});

for (const lang of langs) {
  test(`screenshots in ${lang}`, async ({ page }, info) => {
    await useLanguage(page, lang);
    await signIn(page);
    await expect(page.getByTestId("dashboard-total")).not.toHaveText("");
    await expect(bar(page, lang === "ar" ? "حديقة" : "Park")).toBeVisible();
    await evidence(page, info, "T-21", "dashboard", lang);
  });
}
