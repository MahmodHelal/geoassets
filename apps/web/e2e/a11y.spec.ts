import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { skipOnFirefox, test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import { adminApi, ensureAssets } from "./fixtures.ts";
import { langs, tr, useLanguage, type Lang } from "./support.ts";

/**
 * T-25 — NFR-06 (DEC-45) and PS §12: axe on every screen in both languages and both sizes, no
 * "serious" or "critical" finding; keyboard-only path for D-03 (D-01 in shell.spec, D-06 in
 * register.spec).
 */
test.beforeAll(ensureAssets);

async function axe(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map(
      (v) =>
        `${v.impact} ${v.id}: ${v.help} — ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
    );
}
async function signIn(page: Page, lang: Lang, next: string, user = "e2e.admin") {
  await page.goto(`/signin?next=${encodeURIComponent(next)}`);
  await page.getByLabel(tr(lang, "auth.username")).fill(user);
  await page.getByLabel(tr(lang, "auth.password")).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: tr(lang, "auth.signIn"), exact: true }).click();
}
async function seedAssetId() {
  const api = await adminApi();
  try {
    const body = (await (await api.get(`/api/assets?q=${encodeURIComponent("الملز")}`)).json()) as {
      items: { id: string }[];
    };
    return body.items[0]!.id;
  } finally {
    await api.dispose();
  }
}

for (const lang of langs) {
  test.describe(`accessibility in ${lang}`, () => {
    test.beforeEach(({ page }) => useLanguage(page, lang));

    test("D-01 sign-in", async ({ page }) => {
      await page.goto("/signin");
      await expect(page.getByLabel(tr(lang, "auth.username"))).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });

    test("D-03 / D-04 / D-05 / D-08 assets: map and list, details, delete dialog", async ({
      page,
    }, info) => {
      skipOnFirefox("axe loses its execution context over BiDi; the page itself does not reload");
      const id = await seedAssetId();
      await signIn(page, lang, "/assets");
      await expect(page.getByTestId("result-count")).toBeVisible();
      await expect(page.locator(".leaflet-marker-icon, .marker-cluster").first()).toBeVisible();
      expect(await axe(page), "assets map").toEqual([]);
      const filters = page.getByRole("button", { name: tr(lang, "assets.filters"), exact: true });
      await filters.click();
      expect(await axe(page), "filters open").toEqual([]);
      await filters.click();
      if (info.project.name === "phone") {
        await page.getByRole("button", { name: tr(lang, "assets.list") }).click();
        expect(await axe(page), "assets list (phone)").toEqual([]);
      }
      await page.goto(`/assets?asset=${id}`);
      const details = page.getByRole("region", { name: tr(lang, "details.title") });
      await expect(details).toContainText("حديقة الملز");
      expect(await axe(page), "details").toEqual([]);
      await details.getByRole("button", { name: tr(lang, "common.delete") }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      expect(await axe(page), "delete dialog").toEqual([]);
      await page
        .getByRole("dialog")
        .getByRole("button", { name: tr(lang, "common.cancel") })
        .click();
    });

    test("D-06 register form (with field errors)", async ({ page }) => {
      skipOnFirefox("axe loses its execution context over BiDi; the page itself does not reload");
      await signIn(page, lang, "/assets");
      await page.getByRole("button", { name: tr(lang, "form.register") }).click();
      const form = page.getByRole("region", { name: tr(lang, "form.newAsset") });
      await expect(form).toBeVisible();
      expect(await axe(page), "empty form").toEqual([]);
      await form.getByRole("button", { name: tr(lang, "common.save"), exact: true }).click();
      await expect(form.locator("[aria-invalid=true]").first()).toBeVisible();
      expect(await axe(page), "form with errors").toEqual([]);
    });

    test("D-09 dashboard, D-10 categories, D-11 users, not found", async ({ page }) => {
      skipOnFirefox("axe loses its execution context over BiDi; the page itself does not reload");
      await signIn(page, lang, "/dashboard");
      await expect(page.getByTestId("dashboard-total")).toBeVisible();
      expect(await axe(page), "dashboard").toEqual([]);
      await page.goto("/categories");
      await expect(page.getByRole("row").filter({ hasText: "Park" })).toBeVisible();
      expect(await axe(page), "categories").toEqual([]);
      await page.goto("/users");
      await expect(page.getByRole("row").filter({ hasText: "e2e.viewer" })).toBeVisible();
      expect(await axe(page), "users").toEqual([]);
      await page.goto("/no-such-page");
      await expect(page.getByText(tr(lang, "states.notFound"))).toBeVisible();
      expect(await axe(page), "not found").toEqual([]);
    });
  });
}

test("keyboard only D-03: search, move through the list with the arrows, details open", async ({
  page,
}, info) => {
  test.skip(info.project.name === "phone", "the phone shows map or list; the desktop shows both");
  await signIn(page, "ar", "/assets");
  await expect(page.getByTestId("result-count")).toBeVisible();
  const tabTo = async (match: () => Promise<boolean>, label: string) => {
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      if (await match()) return;
    }
    throw new Error(`could not reach ${label} with Tab`);
  };
  const search = page.getByRole("searchbox", { name: tr("ar", "assets.search") });
  await tabTo(() => search.evaluate((el) => el === document.activeElement), "search");
  const before = await page.getByTestId("result-count").textContent();
  await page.keyboard.type("حديقة");
  await expect(page.getByTestId("result-count")).not.toHaveText(before!);
  const list = page.getByTestId("asset-list");
  await tabTo(() => list.evaluate((el) => el.contains(document.activeElement)), "list");
  await page.keyboard.press("ArrowDown");
  const details = page.getByRole("region", { name: tr("ar", "details.title") });
  await expect(details).toBeVisible();
  const first = await details.textContent();
  await page.keyboard.press("ArrowDown");
  await expect(details).not.toHaveText(first!);
  await expect(page).toHaveURL(/asset=/);
});
