import { expect, type Page } from "@playwright/test";
import { test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import { blankTiles, ensureAssets, seedAssets, XSS_NAME } from "./fixtures.ts";
import { evidence, langs, useLanguage } from "./support.ts";

/** T-17 — F-08–F-10: AC-08.1–08.4, AC-09.1–09.2, AC-10.1–10.7; DS D-03, D-04; ADR-007. */
test.beforeAll(ensureAssets);

let dialogs = 0;
test.beforeEach(async ({ page }) => {
  dialogs = 0;
  page.on("dialog", (d) => {
    dialogs++;
    void d.dismiss();
  });
  await blankTiles(page);
});

async function signIn(page: Page, user = "e2e.viewer", path = "/assets") {
  await page.goto(`/signin?next=${encodeURIComponent(path)}`);
  await page.getByLabel(/اسم المستخدم|Username/).fill(user);
  await page.getByLabel(/كلمة المرور|Password/).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: /^(دخول|Sign in)$/ }).click();
  await expect(page.getByTestId("result-count")).toBeVisible();
}
const count = (page: Page) => page.getByTestId("result-count");
const rows = (page: Page) => page.getByTestId("asset-list").getByRole("option");
const isPhone = (page: Page) => page.viewportSize()!.width < 760;

/** Markers plus the sizes of clusters = assets on the map. */
async function mapTotal(page: Page) {
  return page.evaluate(() => {
    const markers = document.querySelectorAll(".leaflet-marker-icon[data-asset-id]").length;
    const clustered = [...document.querySelectorAll(".marker-cluster")].reduce(
      (n, el) => n + Number(el.textContent?.replace(/\D/g, "") || 0),
      0,
    );
    return markers + clustered;
  });
}

test("AC-08.1 / AC-09.1 / BRL-17 list count = result count = assets on the map", async ({
  page,
}) => {
  await signIn(page);
  await expect(count(page)).toHaveText(`${seedAssets.length} أصول`);
  if (!isPhone(page)) await expect(rows(page)).toHaveCount(seedAssets.length);
  await expect.poll(() => mapTotal(page)).toBe(seedAssets.length);
});

test("AC-08.2 every marker shows its status by shape and names it in its label", async ({
  page,
}) => {
  await signIn(page, "e2e.viewer", "/assets?q=%D8%A7%D9%84%D9%85%D9%84%D8%B2"); // الملز: one marker, not clustered
  const marker = page.locator(".leaflet-marker-icon[data-asset-id]");
  await expect(marker).toHaveCount(1);
  await expect(marker).toHaveAttribute("aria-label", /حديقة الملز — بحالة جيدة/);
  await expect(marker.locator("circle")).toHaveCount(1);
  await expect(page.getByRole("region", { name: "دليل الحالات" })).toContainText("يحتاج إلى صيانة");
});

test("XSS: a name with HTML shows as text in the list and the marker label; no script runs", async ({
  page,
}) => {
  await signIn(page, "e2e.viewer", `/assets?q=${encodeURIComponent("onerror")}`);
  await expect(count(page)).toHaveText("أصل واحد");
  if (isPhone(page)) await page.getByRole("button", { name: "القائمة" }).click();
  await expect(rows(page).first()).toContainText(XSS_NAME);
  await expect(page.locator(".leaflet-marker-icon[data-asset-id]")).toHaveAttribute(
    "aria-label",
    new RegExp(XSS_NAME.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
  );
  await expect(page.locator("img[src='x']")).toHaveCount(0);
  expect(dialogs).toBe(0);
});

test("AC-10.1 / AC-10.2 search ignores ة/ه and is kept in the URL", async ({ page }) => {
  await signIn(page);
  await page.getByRole("searchbox").fill("حديقه");
  await expect(count(page)).toHaveText("3 أصول");
  await expect(page).toHaveURL(/q=%D8%AD%D8%AF%D9%8A%D9%82%D9%87/);
  await page.reload();
  await expect(page.getByRole("searchbox")).toHaveValue("حديقه");
  await expect(count(page)).toHaveText("3 أصول");
});

test("AC-10.3 / AC-10.4 / AC-10.5 category and status filters combine; chips remove them", async ({
  page,
}) => {
  await signIn(page);
  await page.getByRole("button", { name: "الفلاتر" }).click();
  await page.getByLabel("التصنيف", { exact: true }).selectOption({ label: "مدرسة" });
  await expect(count(page)).toHaveText("أصلان");
  await page.getByLabel("الحالة", { exact: true }).selectOption({ label: "بحالة جيدة" });
  await expect(count(page)).toHaveText("أصل واحد");
  await expect.poll(() => mapTotal(page)).toBe(1);
  await page.getByRole("button", { name: "إزالة: مدرسة" }).click();
  await expect(count(page)).toHaveText("4 أصول");
  await page.getByRole("button", { name: "مسح الفلاتر" }).click();
  await expect(count(page)).toHaveText(`${seedAssets.length} أصول`);
});

test("B-29 a second filter during the map's zoom: the map still moves to the new result", async ({
  page,
}) => {
  await signIn(page);
  await page.getByRole("button", { name: "الفلاتر" }).click();
  await expect.poll(() => mapTotal(page)).toBe(seedAssets.length);
  // Timed inside the page: the zoom takes 250 ms, too short for two separate test steps.
  await page.evaluate(async () => {
    const choose = (label: string, option: string) => {
      const field = [...document.querySelectorAll("label")].find((l) => l.textContent === label)!;
      const select = document.getElementById(field.htmlFor) as HTMLSelectElement;
      select.value = [...select.options].find((o) => o.text === option)!.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    };
    choose("التصنيف", "مدرسة");
    await new Promise((r) => setTimeout(r, 120));
    choose("الحالة", "بحالة جيدة");
  });
  await expect(count(page)).toHaveText("أصل واحد");
  // One result: its marker ends in the middle of the map.
  const fromCentre = () =>
    page.evaluate(() => {
      const marker = document.querySelector(".leaflet-marker-icon[data-asset-id]");
      if (!marker) return Infinity;
      const m = marker.getBoundingClientRect();
      const box = document.querySelector(".leaflet-container")!.getBoundingClientRect();
      return Math.hypot(
        m.x + m.width / 2 - box.x - box.width / 2,
        m.y + m.height / 2 - box.y - box.height / 2,
      );
    });
  await expect.poll(fromCentre).toBeLessThan(30);
});

test("AC-10.6 registration date range; a range with no result shows the no-match state", async ({
  page,
}) => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
  await signIn(page, "e2e.viewer", `/assets?from=${today}&to=${today}`);
  await expect(count(page)).toHaveText(`${seedAssets.length} أصول`);
  await page.goto("/assets?to=2020-01-01");
  await expect(count(page)).toHaveText("0 أصل");
  await expect(page.getByText("لا توجد أصول مطابقة").filter({ visible: true })).toHaveCount(1);
});

for (const lang of langs)
  test(`B-26 AC-13.4 filter dates are typed and shown as DD/MM/YYYY in ${lang}`, async ({
    page,
  }) => {
    await useLanguage(page, lang);
    await signIn(page);
    await page.getByRole("button", { name: /^(الفلاتر|Filters)$/ }).click();
    const from = page.getByRole("textbox", { name: /^(تاريخ التسجيل من|Registered from)$/ });
    const to = page.getByRole("textbox", { name: /^(إلى|to)$/ });
    await expect(from).toHaveAttribute("placeholder", "DD/MM/YYYY");

    await from.pressSequentially("03042020"); // the phone's number pad has no slash
    await from.blur();
    await expect(from).toHaveValue("03/04/2020");
    await expect(page).toHaveURL(/from=2020-04-03/); // 3 April, not 4 March
    await page.reload();
    await page.getByRole("button", { name: /^(الفلاتر|Filters)$/ }).click();
    await expect(from).toHaveValue("03/04/2020");

    // An impossible day is named on the field and is not applied.
    await to.fill("12/20/2026");
    await to.blur();
    await expect(to).toHaveAttribute("aria-invalid", "true");
    await expect(page).not.toHaveURL(/to=/);

    // Clearing the filters empties both fields, also the refused one.
    await page.getByRole("button", { name: /^(مسح الفلاتر|Clear filters)$/ }).click();
    await expect(from).toHaveValue("");
    await expect(to).toHaveValue("");
    await expect(to).not.toHaveAttribute("aria-invalid", "true");
    await expect(page).not.toHaveURL(/from=/);
  });

test("B-26 the calendar button opens the browser's calendar; a chosen day fills the field", async ({
  page,
}) => {
  await page.addInitScript(() => {
    // The calendar belongs to the browser and cannot be clicked by a test: choose a day for it.
    HTMLInputElement.prototype.showPicker = function () {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
        this,
        "2020-04-03",
      );
      this.dispatchEvent(new Event("input", { bubbles: true }));
    };
  });
  await signIn(page);
  await page.getByRole("button", { name: "الفلاتر" }).click();
  await page.getByRole("button", { name: "فتح التقويم: تاريخ التسجيل من" }).click();
  await expect(page.getByRole("textbox", { name: "تاريخ التسجيل من" })).toHaveValue("03/04/2020");
  await expect(page).toHaveURL(/from=2020-04-03/);
});

test("AC-10.7 from after to: inline error, the range is not applied", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "الفلاتر" }).click();
  await page.getByRole("textbox", { name: "تاريخ التسجيل من" }).fill("20/12/2026");
  await page.getByRole("textbox", { name: "إلى", exact: true }).fill("01/12/2026");
  await expect(page.getByText("تاريخ البداية بعد تاريخ النهاية. صحّح النطاق.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "إلى", exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(count(page)).toHaveText(`${seedAssets.length} أصول`);
  await expect(page).not.toHaveURL(/to=2026-12-01/);
});

test("AC-10.1 search by number", async ({ page }) => {
  await signIn(page, "e2e.viewer", "/assets?q=3");
  await expect(count(page)).toHaveText("أصل واحد");
});

test("AC-08.3 selecting an asset on the map shows its details", async ({ page }) => {
  await signIn(page, "e2e.viewer", "/assets?q=%D8%A7%D9%84%D9%85%D9%84%D8%B2"); // الملز: one marker, not clustered
  await expect(count(page)).toHaveText("أصل واحد");
  const marker = page.locator(".leaflet-marker-icon[data-asset-id]");
  await expect(marker).toHaveCount(1);
  await marker.click();
  await expect(page).toHaveURL(/asset=/);
  await expect(page.getByRole("region", { name: "تفاصيل الأصل" })).toContainText("حديقة الملز");
});

test("selecting a list row marks the row and its marker", async ({ page }) => {
  await signIn(page);
  if (isPhone(page)) await page.getByRole("button", { name: "القائمة" }).click();
  await rows(page).filter({ hasText: "مدرسة الأمل" }).click();
  await expect(page).toHaveURL(/asset=/);
  if (isPhone(page)) await page.getByRole("button", { name: "الخريطة" }).click();
  await expect(page.locator(".leaflet-marker-icon[data-selected='true']")).toHaveCount(1);
});

for (const lang of langs) {
  test(`ADR-007 the map is not mirrored in ${lang}; screenshots`, async ({ page }, info) => {
    await useLanguage(page, lang);
    await signIn(page);
    const map = page.locator(".leaflet-container");
    const box = (await map.boundingBox())!;
    const zoom = (await page.locator(".leaflet-control-zoom").boundingBox())!;
    const attribution = (await page.locator(".leaflet-control-attribution").boundingBox())!;
    expect(zoom.x - box.x).toBeLessThan(box.width / 2); // zoom stays top-left
    expect(attribution.x + attribution.width).toBeGreaterThan(box.x + box.width - 5); // attribution bottom-right
    await expect(page.locator(".leaflet-control-attribution")).toContainText("OpenStreetMap");
    await expect.poll(() => mapTotal(page)).toBe(seedAssets.length);
    await evidence(page, info, "T-17", "assets", lang);
    if (isPhone(page)) {
      await page.getByRole("button", { name: lang === "ar" ? "القائمة" : "List" }).click();
      await evidence(page, info, "T-17", "assets-list", lang);
    } else {
      await page.getByRole("button", { name: lang === "ar" ? "الفلاتر" : "Filters" }).click();
      await page
        .getByLabel(lang === "ar" ? "الحالة" : "Status", { exact: true })
        .selectOption("good");
      await expect(count(page)).toHaveText(lang === "ar" ? "4 أصول" : "4 assets");
      await evidence(page, info, "T-17", "assets-filtered", lang);
    }
  });
}
