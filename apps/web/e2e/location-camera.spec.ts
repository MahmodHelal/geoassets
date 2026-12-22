import { expect, type Page } from "@playwright/test";
import { test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import { adminApi, blankTiles, deleteAssets, ensureAssets } from "./fixtures.ts";
import { evidence, langs, useLanguage } from "./support.ts";

/**
 * T-20 — F-14 device location (AC-14.1–14.4), F-15 camera (AC-15.1); FD F-14, F-15; DS D-06, D-12.
 * Emulated location only: the real-phone check is recorded in Phase 05 (DEC-58).
 */
test.beforeAll(ensureAssets);
test.beforeEach(({ page }) => blankTiles(page));

const HERE = { latitude: 24.713611, longitude: 46.675312, accuracy: 18 };
const HERE_TEXT = "24.713611, 46.675312";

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
    const body = (await res.json()) as { items: { id: string; name: string }[] };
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

async function signIn(page: Page, path: string) {
  await page.goto(`/signin?next=${encodeURIComponent(path)}`);
  await page.getByLabel(/اسم المستخدم|Username/).fill("e2e.admin");
  await page.getByLabel(/كلمة المرور|Password/).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: /^(دخول|Sign in)$/ }).click();
  await expect(page.getByTestId("result-count")).toBeVisible();
}
const form = (page: Page) =>
  page.getByRole("region", { name: /تسجيل أصل جديد|Register a new asset/ });
const mapBox = (page: Page) => page.locator(".leaflet-container");
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function openRegister(page: Page) {
  await signIn(page, "/assets?q=zz-no-match-zz");
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  return form(page);
}

test("AC-14.1 / AC-14.2 location granted: pin set, accuracy as information, still movable, saves", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(HERE);
  const name = unique("أصل من موقعي");
  const f = await openRegister(page);

  await f.getByRole("button", { name: "استخدام موقعي" }).click();
  await expect(f.getByTestId("point")).toHaveText(HERE_TEXT);
  await expect(f.getByTestId("gps-accuracy")).toHaveText("دقة الموقع تقريبًا ±18 م (معلومة فقط)");
  await expect(page.locator(".ga-pin")).toBeVisible();

  // The Admin can still move the point (AC-14.1); the accuracy then no longer describes it.
  await mapBox(page).focus();
  await page.keyboard.press("ArrowUp");
  await expect(f.getByTestId("point")).not.toHaveText(HERE_TEXT);
  await expect(f.getByTestId("gps-accuracy")).toBeHidden();

  // Accuracy never blocks saving (DEC-32); boundary and nearby run as usual (AC-14.4).
  await f.getByLabel("اسم الأصل").fill(name);
  await f.getByLabel("التصنيف").selectOption({ label: "مسجد" });
  await f.getByLabel("الحالة").selectOption({ label: "بحالة جيدة" });
  await f.getByRole("button", { name: "حفظ", exact: true }).click();
  await expect(page.getByText("تم حفظ الأصل")).toBeVisible();
  expect(await assetsNamed(name)).toHaveLength(1);
});

test("AC-14.3 location permission denied: message, manual placement still works", async ({
  page,
  context,
}) => {
  await context.clearPermissions();
  const f = await openRegister(page);
  await f.getByRole("button", { name: "استخدام موقعي" }).click();
  await expect(f.getByTestId("gps-error")).toHaveText(
    "لم تسمح بالوصول إلى موقعك. حدّد النقطة على الخريطة يدويًا.",
  );
  await expect(f.getByTestId("point")).toHaveText("لم يُحدَّد الموقع بعد");

  await mapBox(page).focus();
  await page.keyboard.press("Enter");
  await expect(f.getByTestId("point")).toHaveText(/^\d+\.\d{6}, \d+\.\d{6}$/);
  await expect(f.getByTestId("gps-error")).toBeHidden(); // a placed point replaces the message
});

test("AC-14.3 location unavailable in this browser: message, manual placement", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "geolocation", { get: () => undefined });
  });
  const f = await openRegister(page);
  await f.getByRole("button", { name: "استخدام موقعي" }).click();
  await expect(f.getByTestId("gps-error")).toHaveText(
    "تعذّر تحديد موقعك على هذا الجهاز. حدّد النقطة على الخريطة يدويًا.",
  );
});

test("AC-15.1 take a photo on a phone: camera input, preview; file upload still there", async ({
  page,
}, info) => {
  const f = await openRegister(page);
  const camera = f.getByRole("button", { name: "التقاط بالكاميرا" });
  await expect(f.getByLabel("الصورة")).toBeVisible(); // upload from a file always remains
  if (info.project.name !== "phone") {
    await expect(camera).toBeHidden(); // desktop: the file input is the camera-less path
    return;
  }
  const input = f.locator('input[type="file"][capture="environment"]');
  await expect(input).toHaveAttribute("accept", "image/jpeg,image/png");
  const chooser = page.waitForEvent("filechooser");
  await camera.click();
  await (await chooser).setFiles({ name: "camera.png", mimeType: "image/png", buffer: PNG });
  await expect(f.getByRole("img", { name: "معاينة الصورة" })).toBeVisible();
});

for (const lang of langs) {
  test(`screenshots in ${lang}: location from the device with accuracy`, async ({
    page,
    context,
  }, info) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation(HERE);
    await useLanguage(page, lang);
    await signIn(page, "/assets?q=zz-no-match-zz");
    await page
      .getByRole("button", { name: lang === "ar" ? "تسجيل أصل" : "Register asset" })
      .click();
    const f = form(page);
    await f
      .getByRole("button", { name: lang === "ar" ? "استخدام موقعي" : "Use my location" })
      .click();
    await expect(f.getByTestId("gps-accuracy")).toBeVisible();
    await evidence(page, info, "T-20", "device-location", lang);
  });
}
