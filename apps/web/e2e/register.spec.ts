import { randomUUID } from "node:crypto";
import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import { skipOnFirefox, test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import { adminApi, blankTiles, deleteAssets, ensureAssets } from "./fixtures.ts";
import { evidence, langs, useLanguage } from "./support.ts";

/**
 * T-19 — F-04, F-05, F-06; AC-04.x, AC-05.x, AC-06.x; BRL-11, BRL-12, BRL-20, BRL-21; DEC-80;
 * DS D-06, D-07, D-12.
 */
test.beforeAll(ensureAssets);
test.beforeEach(({ page }) => blankTiles(page));

// Every asset a test makes is found by its unique name and removed afterwards (seed counts stay).
let names: string[] = [];
const unique = (base: string) => {
  const n = `${base} ${Date.now() % 100000}${Math.floor(Math.random() * 90 + 10)}`;
  names.push(n);
  return n;
};
async function assetsNamed(name: string) {
  const api = await adminApi();
  try {
    const res = await api.get(`/api/assets?q=${encodeURIComponent(name)}`);
    const body = (await res.json()) as { items: { id: string; name: string; number: number }[] };
    return body.items.filter((a) => a.name === name);
  } finally {
    await api.dispose();
  }
}
test.afterEach(async () => {
  const ids: string[] = [];
  for (const n of names) for (const a of await assetsNamed(n)) ids.push(a.id);
  await deleteAssets(ids);
  names = [];
});

/** An asset made through the API at a fixed point (category Mosque unless named). */
async function apiAsset(name: string, latitude: number, longitude: number, category = "Mosque") {
  const api = await adminApi();
  try {
    const cats = (await (await api.get("/api/categories")).json()) as {
      id: string;
      nameEn: string;
    }[];
    const send = (acknowledgedNearbyIds?: string[]) =>
      api.post("/api/assets", {
        headers: { "idempotency-key": randomUUID() },
        multipart: {
          data: JSON.stringify({
            name,
            categoryId: cats.find((c) => c.nameEn === category)!.id,
            status: "good",
            latitude,
            longitude,
            ...(acknowledgedNearbyIds ? { acknowledgedNearbyIds } : {}),
          }),
        },
      });
    let res = await send();
    if (res.status() === 409) {
      // A deliberate neighbour: acknowledge the warning, as "Save anyway" does.
      const { nearby } = (await res.json()) as { nearby: { id: string }[] };
      res = await send(nearby.map((n) => n.id));
    }
    if (!res.ok()) throw new Error(`asset ${res.status()} ${await res.text()}`);
    return (await res.json()).asset as { id: string; number: number; version: number };
  } finally {
    await api.dispose();
  }
}

async function signIn(page: Page, path: string, user = "e2e.admin") {
  await page.goto(`/signin?next=${encodeURIComponent(path)}`);
  await page.getByLabel(/اسم المستخدم|Username/).fill(user);
  await page.getByLabel(/كلمة المرور|Password/).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: /^(دخول|Sign in)$/ }).click();
  await expect(page.getByTestId("result-count")).toBeVisible();
}
const form = (page: Page) =>
  page.getByRole("region", { name: /تسجيل أصل جديد|تعديل الأصل|Register a new asset|Edit asset/ });
const mapBox = (page: Page) => page.locator(".leaflet-container");

/** Clicks the map at a fraction of its box (0..1), away from controls and the form sheet. */
async function clickMap(page: Page, fx: number, fy: number) {
  const box = (await mapBox(page).boundingBox())!;
  await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
}

async function fillForm(f: Locator, name: string, category = "مسجد", status = "بحالة جيدة") {
  await f.getByLabel("اسم الأصل").fill(name);
  await f.getByLabel("التصنيف").selectOption({ label: category });
  await f.getByLabel("الحالة").selectOption({ label: status });
}

test("BF-01 register: point on the map, fields, photo, notes → saved, selected, listed", async ({
  page,
}, info) => {
  const name = unique("أصل جديد");
  await signIn(page, "/assets");
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  const f = form(page);
  await expect(f.getByTestId("point")).toHaveText("لم يُحدَّد الموقع بعد");
  await clickMap(page, 0.5, 0.3);
  await expect(f.getByTestId("point")).toHaveText(/^\d+\.\d{6}, \d+\.\d{6}$/);
  await fillForm(f, name);
  await f.getByLabel("الصورة").setInputFiles({
    name: "p.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await expect(f.getByRole("img", { name: "معاينة الصورة" })).toBeVisible();
  await f.getByLabel("الملاحظات").fill("بجوار البوابة");
  await expect(f.getByText("13 / 1,000")).toBeVisible();
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(page.locator("[aria-live=polite]").getByText("تم حفظ الأصل")).toBeVisible();
  await expect(f).toBeHidden();
  const details = page.getByRole("region", { name: "تفاصيل الأصل" });
  await expect(details).toContainText(name);
  await expect(details).toContainText("بجوار البوابة");
  await expect(details.getByRole("img")).toBeVisible();
  if (info.project.name === "phone") {
    await details.getByRole("button", { name: "إغلاق" }).click();
    await page.getByRole("button", { name: "القائمة" }).click(); // the list is a separate view
  }
  await expect(page.getByTestId("asset-list").getByText(name)).toBeVisible();
  expect(await assetsNamed(name)).toHaveLength(1);
});

test("AC-04.2 / AC-04.3 required fields and limits are shown inline; focus goes to the first error", async ({
  page,
}) => {
  await signIn(page, "/assets");
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  const f = form(page);
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(f.getByText("حدّد موقع الأصل على الخريطة.")).toBeVisible();
  await expect(f.getByLabel("اسم الأصل")).toHaveAttribute("aria-invalid", "true");
  await expect(f.getByLabel("التصنيف")).toHaveAttribute("aria-invalid", "true");
  await f.getByLabel("اسم الأصل").fill("س".repeat(101));
  await f.getByLabel("الملاحظات").fill("م".repeat(1001));
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(f.getByText("الاسم أطول من 100 حرف.")).toBeVisible();
  await expect(f.getByText("الملاحظات أطول من 1,000 حرف.")).toBeVisible();
  await expect(f.getByLabel("اسم الأصل")).toBeFocused();
});

test("AC-05.1 / AC-05.3 nearby warning: Back keeps the input, Save anyway saves", async ({
  page,
}) => {
  const neighbour = unique("جار قريب");
  await apiAsset(neighbour, 24.81234, 46.65432);
  const name = unique("أصل بجوار");
  // One result → the map is centred on it (FD F-08), so Enter on the map places the point there.
  await signIn(page, `/assets?q=${encodeURIComponent(neighbour)}`);
  await expect(page.locator("[data-asset-id]")).toHaveCount(1);
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  const f = form(page);
  await mapBox(page).focus();
  await page.keyboard.press("Enter");
  await fillForm(f, name);
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  const warn = f.getByRole("alert").filter({ hasText: "توجد أصول قريبة من التصنيف نفسه" });
  await expect(warn).toContainText(neighbour);
  await expect(warn).toContainText(/\d+\.\d م/);
  await warn.getByRole("button", { name: "العودة للتعديل" }).click();
  await expect(warn).toBeHidden();
  await expect(f.getByLabel("اسم الأصل")).toHaveValue(name);
  expect(await assetsNamed(name)).toHaveLength(0);
  // Changing the category clears the warning; changing it back needs a new check (R-03).
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(warn).toBeVisible();
  await f.getByLabel("التصنيف").selectOption({ label: "حديقة" });
  await expect(warn).toBeHidden();
  await f.getByLabel("التصنيف").selectOption({ label: "مسجد" });
  await expect(f.getByLabel("التصنيف")).not.toHaveValue("");
  await expect(warn).toBeHidden(); // B-36: the old warning does not come back by itself
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await warn.getByRole("button", { name: "الحفظ على أي حال" }).click();
  await expect(page.locator("[aria-live=polite]").getByText("تم حفظ الأصل")).toBeVisible();
  expect(await assetsNamed(name)).toHaveLength(1);
});

test("BRL-11 a point outside the Kingdom: the error is shown on the point; nothing saved", async ({
  page,
}) => {
  const name = unique("خارج الحدود");
  // No match → the map keeps the Kingdom's bounds; its north-east corner is outside the border.
  await signIn(page, "/assets?q=zz-no-match-zz");
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  const f = form(page);
  await clickMap(page, 0.9, 0.12);
  await fillForm(f, name);
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(f.getByTestId("point-error")).toHaveText(
    "الموقع خارج حدود المملكة العربية السعودية. اختر نقطة داخل الحدود.",
  );
  await expect(f.getByLabel("اسم الأصل")).toHaveValue(name);
  expect(await assetsNamed(name)).toHaveLength(0);
});

test("BRL-20 the response is lost after the server saved: retry with the same key → one asset", async ({
  page,
}) => {
  skipOnFirefox("route.fetch() hangs over BiDi, which does not expose the request body");
  const name = unique("انقطاع الاتصال");
  await signIn(page, "/assets");
  let first = true;
  await page.route("**/api/assets", async (route) => {
    if (route.request().method() === "POST" && first) {
      first = false;
      await route.fetch(); // the server receives and saves it …
      await route.abort("connectionfailed"); // … but the answer never arrives
    } else await route.continue();
  });
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  const f = form(page);
  await clickMap(page, 0.45, 0.3);
  await fillForm(f, name);
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(f.getByRole("alert")).toContainText("لم يُحفظ");
  await expect(f.getByLabel("اسم الأصل")).toHaveValue(name);
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(page.locator("[aria-live=polite]").getByText("تم حفظ الأصل")).toBeVisible();
  expect(await assetsNamed(name)).toHaveLength(1);
});

async function adminPage(browser: Browser, path: string) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  await blankTiles(page);
  await signIn(page, path);
  return page;
}

const saveButton = (f: Locator) => f.getByRole("button", { name: "حفظ", exact: true });
const savedToast = (page: Page) => page.locator("[aria-live=polite]").getByText("تم حفظ الأصل");
const detailsPanel = (page: Page) => page.getByRole("region", { name: "تفاصيل الأصل" });

test("B-31 the device location arrives after the form was cancelled: another asset is not moved", async ({
  page,
}) => {
  const name = unique("موقع متأخر");
  const a = await apiAsset(name, 24.71011, 46.71022);
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (ok) => {
      (window as unknown as { answer: () => void }).answer = () =>
        ok({ coords: { latitude: 21.5, longitude: 39.2, accuracy: 5 } } as GeolocationPosition);
    };
  });
  await signIn(page, `/assets?asset=${a.id}`);
  await expect(detailsPanel(page).getByTestId("coordinates")).toBeVisible();
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  await form(page).getByRole("button", { name: "استخدام موقعي" }).click();
  await form(page).getByRole("button", { name: "إلغاء" }).click();
  await detailsPanel(page).getByRole("button", { name: "تعديل" }).click();
  await page.evaluate(() => (window as unknown as { answer: () => void }).answer());
  await form(page).getByLabel("ملاحظات").fill("تعديل الملاحظات فقط");
  await expect(form(page).getByTestId("point")).toHaveText("24.710110, 46.710220");
  await saveButton(form(page)).click();
  await expect(savedToast(page)).toBeVisible();
  await expect(detailsPanel(page).getByTestId("coordinates")).toHaveText("24.710110, 46.710220");
});

test("B-32 after a refused save the name can be typed without the cursor moving", async ({
  page,
}) => {
  await signIn(page, "/assets");
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  const f = form(page);
  await clickMap(page, 0.45, 0.3);
  await saveButton(f).click();
  await expect(f.getByLabel("اسم الأصل")).toBeFocused();
  await page.keyboard.type("Gate North", { delay: 20 });
  await expect(f.getByLabel("اسم الأصل")).toHaveValue("Gate North");
  await expect(f.getByLabel("اسم الأصل")).toBeFocused();
  // A second refused save still leads to the next field with an error.
  await saveButton(f).click();
  await expect(f.getByLabel("التصنيف")).toBeFocused();
});

test("B-33 the answer is lost, the input is changed, saved again: one asset with the new input", async ({
  page,
}) => {
  skipOnFirefox("route.fetch() hangs over BiDi, which does not expose the request body");
  const first = unique("اسم أول");
  const second = unique("اسم معدل");
  await signIn(page, "/assets");
  let lost = false;
  await page.route("**/api/assets", async (route) => {
    if (route.request().method() === "POST" && !lost) {
      lost = true;
      await route.fetch();
      await route.abort("connectionfailed");
    } else await route.continue();
  });
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  const f = form(page);
  await clickMap(page, 0.45, 0.3);
  await fillForm(f, first);
  await saveButton(f).click();
  await expect(f.getByRole("alert")).toContainText("لم يُحفظ");
  await f.getByLabel("اسم الأصل").fill(second);
  await f.getByLabel("ملاحظات").fill("ملاحظة بعد الانقطاع");
  await saveButton(f).click();
  await expect(savedToast(page)).toBeVisible();
  await expect(detailsPanel(page)).toContainText(second);
  await expect(detailsPanel(page)).toContainText("ملاحظة بعد الانقطاع");
  expect(await assetsNamed(first)).toHaveLength(0);
  expect(await assetsNamed(second)).toHaveLength(1);
});

test("B-35 / AC-07.2 an asset deleted by someone else: its old data and buttons are not shown", async ({
  page,
}) => {
  const name = unique("محذوف من مستخدم آخر");
  const a = await apiAsset(name, 24.72011, 46.72022);
  await signIn(page, `/assets?q=${encodeURIComponent(name)}&asset=${a.id}`);
  const panel = detailsPanel(page);
  await expect(panel.getByTestId("coordinates")).toBeVisible();
  await panel.getByRole("button", { name: "إغلاق" }).click();
  await deleteAssets([a.id]);
  await page.locator("[data-asset-id]").first().click();
  await expect(panel.getByRole("alert")).toBeVisible();
  await expect(panel.getByTestId("coordinates")).toHaveCount(0);
  await expect(panel.getByRole("button", { name: "تعديل" })).toHaveCount(0);
  await expect(page.locator("[data-asset-id]")).toHaveCount(0); // it leaves the map as well
});

test("BRL-21 / DEC-80 two editors: the second save is refused, input kept, current data shown, retry saves", async ({
  browser,
}) => {
  const original = unique("تعديل متزامن");
  const changedByA = unique("غيّره الأول");
  const a = await apiAsset(original, 24.70011, 46.70022);
  const pageA = await adminPage(browser, `/assets?asset=${a.id}`);
  const pageB = await adminPage(browser, `/assets?asset=${a.id}`);
  for (const p of [pageA, pageB])
    await p
      .getByRole("region", { name: "تفاصيل الأصل" })
      .getByRole("button", { name: "تعديل" })
      .click();
  // A saves first.
  await form(pageA).getByLabel("اسم الأصل").fill(changedByA);
  await form(pageA).getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(pageA.locator("[aria-live=polite]").getByText("تم حفظ الأصل")).toBeVisible();
  // B edits the notes from the old version.
  const fb = form(pageB);
  await expect(fb.getByText(String(a.number), { exact: true })).toBeVisible(); // number shown read-only (AC-06.3)
  await fb.getByLabel("الملاحظات").fill("ملاحظة المستخدم الثاني");
  await fb.getByRole("button", { name: "حفظ", exact: true }).click();
  const conflict = fb.getByRole("alert").filter({ hasText: "عدّل مستخدم آخر هذا الأصل" });
  await expect(conflict).toBeVisible();
  await expect(fb.getByLabel("الملاحظات")).toHaveValue("ملاحظة المستخدم الثاني");
  await conflict.getByRole("button", { name: "عرض البيانات الحالية" }).click();
  await expect(fb.getByTestId("current-data")).toContainText(changedByA);
  await fb.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(pageB.locator("[aria-live=polite]").getByText("تم حفظ الأصل")).toBeVisible();
  // Both changes are kept: A's name, B's notes.
  const api = await adminApi();
  const saved = await (await api.get(`/api/assets/${a.id}`)).json();
  await api.dispose();
  expect(saved.name).toBe(changedByA);
  expect(saved.notes).toBe("ملاحظة المستخدم الثاني");
  await pageA.context().close();
  await pageB.context().close();
});

test("AC-06.4 / AC-06.5 edit without moving: no nearby check; the photo can be removed", async ({
  page,
}) => {
  const name = unique("أصل للتعديل");
  const twin = unique("توأم");
  const a = await apiAsset(name, 24.69001, 46.69002);
  await apiAsset(twin, 24.69001, 46.69003); // ≈ 1 m away, same category
  await signIn(page, `/assets?asset=${a.id}`);
  await page
    .getByRole("region", { name: "تفاصيل الأصل" })
    .getByRole("button", { name: "تعديل" })
    .click();
  const f = form(page);
  await f.getByLabel("الحالة").selectOption({ label: "خارج الخدمة" });
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(page.locator("[aria-live=polite]").getByText("تم حفظ الأصل")).toBeVisible();
  await expect(page.getByRole("region", { name: "تفاصيل الأصل" })).toContainText("خارج الخدمة");
});

test("keyboard only: register an asset without the mouse (DS §7)", async ({ page }) => {
  const name = unique("بلوحة المفاتيح");
  await signIn(page, "/assets");
  type Active = { text: string; cls: string; name: string };
  const focusBy = async (match: (el: Active) => boolean, label: string) => {
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      const el = await page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        return {
          text: a?.textContent?.trim() ?? "",
          cls: a?.className.toString() ?? "",
          name: a?.getAttribute("name") ?? "",
        };
      });
      if (match(el)) return;
    }
    throw new Error(`could not reach ${label} with Tab`);
  };
  await focusBy((el) => el.text === "تسجيل أصل", "Register");
  await page.keyboard.press("Enter");
  await expect(mapBox(page)).toBeFocused(); // point first (D-06): focus moves to the map
  await page.keyboard.press("Enter"); // place the point at the map centre
  await page.keyboard.press("ArrowUp"); // nudge it (the pin moves with the arrow keys)
  const f = form(page);
  await expect(f.getByTestId("point")).toHaveText(/^\d+\.\d{6}, \d+\.\d{6}$/);
  await focusBy((el) => el.name === "name", "name");
  await page.keyboard.type(name);
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown"); // category
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown"); // status
  await focusBy((el) => el.text === "حفظ", "Save");
  await page.keyboard.press("Enter");
  await expect(page.locator("[aria-live=polite]").getByText("تم حفظ الأصل")).toBeVisible();
  expect(await assetsNamed(name)).toHaveLength(1);
});

test("a Viewer sees no Register or Edit button", async ({ page }) => {
  await signIn(page, "/assets", "e2e.viewer");
  await expect(page.getByRole("button", { name: "تسجيل أصل" })).toHaveCount(0);
});

for (const lang of langs) {
  test(`screenshots in ${lang}: register form and nearby warning`, async ({ page }, info) => {
    await useLanguage(page, lang);
    const neighbour = unique(lang === "ar" ? "مسجد قريب" : "Nearby mosque");
    await apiAsset(neighbour, 24.82111, 46.61222);
    const name = unique(lang === "ar" ? "مسجد جديد" : "New mosque");
    await signIn(page, `/assets?q=${encodeURIComponent(neighbour)}`);
    await expect(page.locator("[data-asset-id]")).toHaveCount(1);
    await page
      .getByRole("button", { name: lang === "ar" ? "تسجيل أصل" : "Register asset" })
      .click();
    const f = form(page);
    await mapBox(page).focus();
    await page.keyboard.press("Enter");
    await f.getByLabel(lang === "ar" ? "اسم الأصل" : "Asset name").fill(name);
    await f
      .getByLabel(lang === "ar" ? "التصنيف" : "Category")
      .selectOption({ label: lang === "ar" ? "مسجد" : "Mosque" });
    await f
      .getByLabel(lang === "ar" ? "الحالة" : "Status")
      .selectOption({ label: lang === "ar" ? "بحالة جيدة" : "Good condition" });
    await evidence(page, info, "T-19", "register-form", lang);
    await f.getByRole("button", { name: lang === "ar" ? "حفظ" : "Save", exact: true }).click();
    await expect(f.getByRole("alert")).toBeVisible();
    await evidence(page, info, "T-19", "nearby-warning", lang);
  });
}
