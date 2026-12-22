import { expect } from "@playwright/test";
import { test } from "./test.ts";
import { evidence, langs, useLanguage } from "./support.ts";

/** T-15 — F-13 (AC-13.1–13.4) and the component gallery in both directions. */
test("AC-13.1 first visit: Arabic, right to left", async ({ page }) => {
  await page.goto("/dev/components");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("مكونات الواجهة");
});

test("AC-13.2 the language switch persists after a reload", async ({ page }) => {
  await page.goto("/dev/components");
  await page.getByRole("button", { name: "تغيير اللغة إلى الإنجليزية" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Interface components");
});

for (const lang of langs) {
  test(`gallery in ${lang}: dates Latin DD/MM/YYYY, statuses with text, dialog and toast`, async ({
    page,
  }, info) => {
    await useLanguage(page, lang);
    await page.goto("/dev/components");
    await expect(page.getByText("15/12/2026 · 12,345")).toBeVisible(); // AC-13.3
    const field = page.getByRole("textbox").nth(1);
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription(
      lang === "ar" ? "هذا الحقل مطلوب." : "This field is required.",
    );
    // Logical properties: the page mirrors — the language button sits at the inline end.
    const box = await page
      .getByRole("button", {
        name: lang === "ar" ? "تغيير اللغة إلى الإنجليزية" : "Switch the language to Arabic",
      })
      .boundingBox();
    const width = page.viewportSize()!.width;
    expect(lang === "ar" ? box!.x < width / 2 : box!.x > width / 2).toBe(true);
    await evidence(page, info, "T-15", "components", lang);
    await page.getByRole("button", { name: lang === "ar" ? "فتح نافذة" : "Open dialog" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await page
      .getByRole("button", { name: lang === "ar" ? "إظهار رسالة" : "Show a message" })
      .click();
    await expect(
      page.locator("[aria-live=polite]").getByText(lang === "ar" ? "تم حفظ الأصل" : "Asset saved"),
    ).toBeVisible();
  });
}
