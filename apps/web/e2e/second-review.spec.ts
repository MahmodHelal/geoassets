import { randomUUID } from "node:crypto";
import { expect, type Page, type Route } from "@playwright/test";
import { skipOnFirefox, test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import {
  adminApi,
  blankTiles,
  createScratchCategory,
  createScratchUser,
  deleteAssets,
  deleteCategories,
  ensureAssets,
} from "./fixtures.ts";

/** B-43 to B-61: defects found by the second Codex review (2026-12-23), one test for each. */
test.beforeAll(ensureAssets);
test.beforeEach(({ page }) => blankTiles(page));

let cats: string[] = [];
let names: string[] = [];
test.afterEach(async () => {
  const ids: string[] = [];
  for (const n of names) for (const a of await assetsNamed(n)) ids.push(a.id);
  await deleteAssets(ids);
  await deleteCategories(cats);
  cats = [];
  names = [];
});
const unique = (base: string) => {
  const n = `${base} ${Date.now() % 100000}${Math.floor(Math.random() * 90 + 10)}`;
  names.push(n);
  return n;
};

/** One call as e2e.admin, outside the page under test. */
async function asAdmin<T>(run: (api: Awaited<ReturnType<typeof adminApi>>) => Promise<T>) {
  const api = await adminApi();
  try {
    return await run(api);
  } finally {
    await api.dispose();
  }
}
type Item = { id: string; name: string; version: number; notes: string | null };
const assetsNamed = (name: string) =>
  asAdmin(async (api) => {
    const res = await api.get(`/api/assets?q=${encodeURIComponent(name)}`);
    return ((await res.json()) as { items: Item[] }).items.filter((a) => a.name === name);
  });
const assetDetail = (id: string) =>
  asAdmin(
    async (api) =>
      (await (await api.get(`/api/assets/${id}`)).json()) as { version: number; hasPhoto: boolean },
  );
async function scratchCategory() {
  const c = await createScratchCategory("review2");
  cats.push(c.id);
  return c;
}
const apiAsset = (name: string, categoryId: string, latitude: number, longitude: number) =>
  asAdmin(async (api) => {
    const res = await api.post("/api/assets", {
      headers: { "idempotency-key": randomUUID() },
      multipart: {
        data: JSON.stringify({ name, categoryId, status: "good", latitude, longitude }),
      },
    });
    if (!res.ok()) throw new Error(`asset ${res.status()} ${await res.text()}`);
    return (await res.json()).asset as Item;
  });

async function fillSignIn(page: Page, user: string) {
  await page.getByLabel(/اسم المستخدم|Username/).fill(user);
  await page.getByLabel(/كلمة المرور|Password/).fill(E2E_PASSWORD);
  await page.getByRole("button", { name: /^(دخول|Sign in)$/ }).click();
}
async function signIn(page: Page, path: string, user = "e2e.admin") {
  await page.goto(`/signin?next=${encodeURIComponent(path)}`);
  await fillSignIn(page, user);
  await expect(page).not.toHaveURL(/\/signin/);
}
const isPhone = (page: Page) => page.viewportSize()!.width < 760;
const row = (page: Page, text: string) => page.getByRole("row").filter({ hasText: text });
const save = (page: Page) => page.getByRole("button", { name: "حفظ", exact: true });
const form = (page: Page) => page.getByRole("region", { name: /تسجيل أصل جديد|تعديل الأصل/ });
const details = (page: Page) => page.getByRole("region", { name: "تفاصيل الأصل" });
const problem = (status: number, code: string) => ({
  status,
  contentType: "application/problem+json",
  body: JSON.stringify({ status, code }),
});

/** Holds the matching requests until release() is called. */
async function hold(page: Page, url: string, method: string) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  let arrived = () => {};
  const started = new Promise<void>((resolve) => (arrived = resolve));
  await page.route(url, async (route) => {
    if (route.request().method() !== method) return route.fallback();
    arrived();
    await gate;
    await route.continue().catch(() => {}); // the page may have given the request up
  });
  return { release: () => release(), started };
}

async function openRegister(page: Page, name: string, status = "بحالة جيدة", category = "مسجد") {
  await page.getByRole("button", { name: "تسجيل أصل" }).click();
  const box = (await page.locator(".leaflet-container").boundingBox())!;
  // A free point: tests that run in parallel must not meet each other's assets.
  await page.mouse.click(
    box.x + box.width * (0.42 + Math.random() * 0.1),
    box.y + box.height * (0.28 + Math.random() * 0.08),
  );
  const f = form(page);
  await expect(f.getByTestId("point")).toContainText(/\d\.\d{6}/);
  await f.getByLabel("اسم الأصل").fill(name);
  await f.getByLabel("التصنيف").selectOption({ label: category });
  await f.getByLabel("الحالة").selectOption({ label: status });
  return f;
}
const saveForm = (page: Page) => form(page).getByRole("button", { name: "حفظ", exact: true });

test("B-43 users: another account cannot be opened while a save is running", async ({ page }) => {
  const alice = await createScratchUser();
  const bob = await createScratchUser();
  await signIn(page, "/users");
  await row(page, alice.username).getByRole("button", { name: "تعديل" }).click();
  await page.getByLabel("الاسم الكامل").fill("اسم معدل تجريبي");
  const patch = await hold(page, `**/api/users/${alice.id}`, "PATCH");
  await save(page).click();
  await patch.started;
  await expect(row(page, bob.username).getByRole("button", { name: "تعديل" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "إلغاء" })).toBeDisabled();
  patch.release();
  await expect(row(page, bob.username).getByRole("button", { name: "تعديل" })).toBeEnabled();
});

test("B-43 categories: another category cannot be opened while a save is running", async ({
  page,
}) => {
  const first = await scratchCategory();
  const second = await scratchCategory();
  await signIn(page, "/categories");
  await row(page, first.nameEn).getByRole("button", { name: "تعديل" }).click();
  const patch = await hold(page, `**/api/categories/${first.id}`, "PATCH");
  await save(page).click();
  await patch.started;
  await expect(row(page, second.nameEn).getByRole("button", { name: "تعديل" })).toBeDisabled();
  patch.release();
  await expect(row(page, second.nameEn).getByRole("button", { name: "تعديل" })).toBeEnabled();
});

test("B-44 a retry after a lost answer keeps what another Administrator added meanwhile", async ({
  page,
}) => {
  skipOnFirefox("route.fetch() hangs over BiDi, which does not expose the request body");
  const name = unique("إعادة بعد تعديل غيري");
  await signIn(page, "/assets");
  let lost = false;
  await page.route("**/api/assets", async (route: Route) => {
    if (route.request().method() === "POST" && !lost) {
      lost = true;
      await route.fetch();
      await route.abort("connectionfailed");
    } else await route.continue();
  });
  const f = await openRegister(page, name);
  await saveForm(page).click();
  await expect(f.getByRole("alert")).toContainText("لم يُحفظ");

  const [stored] = await assetsNamed(name);
  const edit = (data: object) =>
    asAdmin((api) =>
      api.patch(`/api/assets/${stored!.id}`, { multipart: { data: JSON.stringify(data) } }),
    );
  expect((await edit({ version: 1, notes: "أضافها مدير آخر" })).ok()).toBe(true);

  await saveForm(page).click();
  await expect(details(page)).toContainText("أضافها مدير آخر");
});

test("B-44 a retry with changed input shows the conflict first, then saves only that change", async ({
  page,
}) => {
  skipOnFirefox("route.fetch() hangs over BiDi, which does not expose the request body");
  const name = unique("تعارض بعد انقطاع");
  const changed = unique("اسم بعد الانقطاع");
  await signIn(page, "/assets");
  let lost = false;
  await page.route("**/api/assets", async (route: Route) => {
    if (route.request().method() === "POST" && !lost) {
      lost = true;
      await route.fetch();
      await route.abort("connectionfailed");
    } else await route.continue();
  });
  const f = await openRegister(page, name);
  await saveForm(page).click();
  await expect(f.getByRole("alert")).toContainText("لم يُحفظ");
  const [stored] = await assetsNamed(name);
  await asAdmin((api) =>
    api.patch(`/api/assets/${stored!.id}`, {
      multipart: { data: JSON.stringify({ version: 1, notes: "أضافها مدير آخر" }) },
    }),
  );
  await f.getByLabel("اسم الأصل").fill(changed);
  await saveForm(page).click();
  await expect(f.getByRole("alert")).toContainText("عدّل مستخدم آخر");
  expect(await assetsNamed(changed)).toHaveLength(0);
  await saveForm(page).click();
  await expect(details(page)).toContainText(changed);
  await expect(details(page)).toContainText("أضافها مدير آخر");
  expect(await assetsNamed(name)).toHaveLength(0);
});

test("B-45 a save started by one Administrator does not go on as the next one", async ({
  page,
}) => {
  const target = await createScratchUser();
  const next = await createScratchUser("admin");
  await signIn(page, "/users");
  const resets: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/password")) resets.push(r.url());
  });
  await row(page, target.username).getByRole("button", { name: "تعديل" }).click();
  await page.getByLabel("الاسم الكامل").fill("اسم معدل تجريبي");
  await page.getByLabel("كلمة المرور الجديدة").fill("E2e-Local-Test-Pass-2");
  const patch = await hold(page, `**/api/users/${target.id}`, "PATCH");
  await save(page).click();
  await patch.started;
  await page.getByRole("button", { name: "تسجيل الخروج" }).click();
  await expect(page).toHaveURL(/\/signin/);
  await fillSignIn(page, next.username);
  await expect(page).not.toHaveURL(/\/signin/);
  const answered = page.waitForResponse((r) => r.request().method() === "PATCH");
  patch.release();
  await answered;
  await page.waitForTimeout(500);
  expect(resets).toEqual([]);
});

test("B-46 signing out in one tab closes the protected screen in the other", async ({ page }) => {
  await signIn(page, "/users");
  await expect(row(page, "e2e.viewer")).toBeVisible();
  const other = await page.context().newPage();
  await blankTiles(other);
  await other.goto("/assets");
  await other.getByRole("button", { name: "تسجيل الخروج" }).click();
  await expect(other).toHaveURL(/\/signin/);
  await expect(page).toHaveURL(/\/signin/);
  await expect(page.getByRole("row")).toHaveCount(0);
  await fillSignIn(other, "e2e.viewer");
  await expect(other).not.toHaveURL(/\/signin/);
  await expect(page.getByRole("row")).toHaveCount(0);
});

test("B-47 an Administrator made Viewer leaves the Users screen at the next refused action", async ({
  page,
}) => {
  const demoted = await createScratchUser("admin");
  await signIn(page, "/users", demoted.username);
  await expect(row(page, "e2e.inactive")).toBeVisible();
  const res = await asAdmin((api) =>
    api.patch(`/api/users/${demoted.id}`, { data: { role: "viewer", version: demoted.version } }),
  );
  expect(res.ok()).toBe(true);
  await row(page, "e2e.inactive").getByRole("button", { name: "تفعيل" }).click();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "المستخدمون" })).toHaveCount(0);
});

test("B-48 a sign-out that did not reach the server says so and stays", async ({ page }) => {
  await signIn(page, "/dashboard");
  await page.route("**/api/auth/logout", (route) => route.abort("connectionfailed"));
  await page.getByRole("button", { name: "تسجيل الخروج" }).click();
  await expect(page.getByRole("status").getByText("تعذّر الاتصال")).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.unroute("**/api/auth/logout");
  await page.getByRole("button", { name: "تسجيل الخروج" }).click();
  await expect(page).toHaveURL(/\/signin/);
});

test("B-49 a late answer to the first session check does not end a new session", async ({
  page,
}) => {
  let signedIn = false;
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/auth/me", async (route) => {
    if (signedIn) return route.continue();
    await gate;
    await route.fulfill(problem(401, "unauthenticated")).catch(() => {});
  });
  await page.goto("/signin?next=%2Fassets");
  await fillSignIn(page, "e2e.admin");
  await expect(page).toHaveURL(/\/assets/);
  signedIn = true;
  const thrownOut: string[] = [];
  page.on("framenavigated", (f) => {
    if (f.url().includes("/signin")) thrownOut.push(f.url());
  });
  release();
  await page.waitForTimeout(700);
  expect(thrownOut).toEqual([]);
  await expect(page.getByTestId("result-count")).toBeVisible();
});

test("B-50 the session ends while registering: after sign-in the form is back and saves once", async ({
  page,
}) => {
  const name = unique("نموذج بعد انتهاء الجلسة");
  await signIn(page, "/assets");
  const f = await openRegister(page, name);
  await f.getByLabel("ملاحظات").fill("ملاحظة تجريبية");
  const point = await f.getByTestId("point").textContent();
  await page.context().clearCookies();
  await saveForm(page).click();
  await expect(page).toHaveURL(/\/signin/);
  await fillSignIn(page, "e2e.admin");
  await expect(form(page).getByLabel("اسم الأصل")).toHaveValue(name);
  await expect(form(page).getByLabel("ملاحظات")).toHaveValue("ملاحظة تجريبية");
  await expect(form(page).getByTestId("point")).toHaveText(point!);
  await saveForm(page).click();
  await expect(details(page)).toContainText(name);
  expect(await assetsNamed(name)).toHaveLength(1);
});

test("B-50 the kept form is not given to another account", async ({ page }) => {
  const other = await createScratchUser("admin");
  await signIn(page, "/assets");
  await openRegister(page, unique("نموذج مدير آخر"));
  await page.context().clearCookies();
  await saveForm(page).click();
  await expect(page).toHaveURL(/\/signin/);
  await fillSignIn(page, other.username);
  await expect(page.getByTestId("result-count")).toBeVisible();
  await expect(form(page)).toHaveCount(0);
});

test("B-51 the page does not render without end while the assets are loading", async ({ page }) => {
  const loops: string[] = [];
  page.on("console", (m) => {
    if (m.text().includes("Maximum update depth")) loops.push(m.text());
  });
  const list = await hold(page, "**/api/assets", "GET");
  await signIn(page, "/assets");
  await list.started;
  await page.waitForTimeout(700);
  expect(loops).toHaveLength(0);
  list.release();
  await expect(page.locator("[data-ready=true]")).toBeVisible();
});

test("B-52 a filter chosen right after typing a search is kept", async ({ page }) => {
  await signIn(page, "/assets");
  await page.getByRole("button", { name: "الفلاتر", exact: true }).click();
  await page.evaluate(() => {
    const set = (el: Element, proto: object, value: string, type: string) => {
      Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
      el.dispatchEvent(new Event(type, { bubbles: true }));
    };
    const search = document.querySelector("input[type=search]")!;
    set(search, HTMLInputElement.prototype, "حديقة", "input");
    const status = [...document.querySelectorAll("#asset-filters select")][1]!;
    set(status, HTMLSelectElement.prototype, "good", "change");
  });
  await expect(page).toHaveURL(/q=/);
  await expect(page).toHaveURL(/status=good/);
});

test("B-53 the Assets link clears the search box and the dates together with the results", async ({
  page,
}) => {
  await signIn(page, `/assets?q=${encodeURIComponent("حديقة")}&from=2026-01-01`);
  await page.getByRole("button", { name: "الفلاتر", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "تاريخ التسجيل من" })).toHaveValue("01/01/2026");
  await page.getByRole("link", { name: "الأصول" }).click();
  await expect(page).toHaveURL(/\/assets$/);
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await expect(page.getByRole("textbox", { name: "تاريخ التسجيل من" })).toHaveValue("");
});

test("B-54 a link with a date that does not exist opens the page without that filter", async ({
  page,
}) => {
  for (const bad of ["from=bad", "from=2026-02-31", "to=0000-01-01"]) {
    await signIn(page, `/assets?${bad}`);
    await expect(page.locator("[data-ready=true]")).toBeVisible();
    await expect(page.getByRole("searchbox")).toBeVisible();
    await page.context().clearCookies();
  }
});

test("B-54 the year 0000 is refused as a date", async ({ page }) => {
  await signIn(page, "/assets");
  await page.getByRole("button", { name: "الفلاتر", exact: true }).click();
  await page.getByRole("textbox", { name: "تاريخ التسجيل من" }).fill("01/01/0000");
  await page.getByRole("textbox", { name: "تاريخ التسجيل من" }).blur();
  await expect(page.getByText("اكتب تاريخًا صحيحًا")).toBeVisible();
  await expect(page).toHaveURL(/\/assets$/);
});

test("B-55 phone: filtering in the list, then back to the map: the results are in view", async ({
  page,
}) => {
  test.skip(!isPhone(page), "the map is hidden behind the list on the phone size only");
  const c = await scratchCategory();
  await apiAsset(unique("بعيد أول"), c.id, 24.91234, 46.51234);
  await apiAsset(unique("بعيد ثان"), c.id, 21.61234, 39.21234);
  // Start close to one asset, so the map has to move to show the next results.
  await signIn(page, `/assets?q=${encodeURIComponent("حديقة الملز")}`);
  await expect(page.locator("[data-asset-id]")).toHaveCount(1);
  await page.getByRole("button", { name: "القائمة", exact: true }).click();
  await expect(page.locator(".leaflet-container")).toBeHidden();
  await page.getByRole("searchbox").fill("");
  await expect(page).not.toHaveURL(/q=/);
  await page.getByRole("button", { name: "الفلاتر", exact: true }).click();
  await page.getByLabel("التصنيف").selectOption({ label: c.nameAr });
  await expect(page.getByTestId("result-count")).toHaveText("أصلان");
  await page.getByRole("button", { name: "الفلاتر", exact: true }).click();
  await page.getByRole("button", { name: "الخريطة", exact: true }).click();
  await expect(page.locator("[data-asset-id]")).toHaveCount(2);
  for (const m of await page.locator("[data-asset-id]").all()) await expect(m).toBeInViewport();
});

test("B-56 phone: assets that cannot be loaded are reported on the map with a retry", async ({
  page,
}) => {
  test.skip(!isPhone(page), "the list with its own message is always visible on the desktop size");
  let broken = true;
  await page.route("**/api/assets?**", (route) =>
    broken ? route.fulfill(problem(500, "internal")) : route.continue(),
  );
  await signIn(page, "/assets?status=good");
  const alert = page.getByRole("alert").filter({ hasText: "تعذّر تحميل البيانات" });
  await expect(alert.filter({ visible: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("لا توجد أصول مطابقة").filter({ visible: true })).toHaveCount(0);
  broken = false;
  await page.getByRole("button", { name: "حاول مرة أخرى" }).filter({ visible: true }).click();
  await expect(page.locator("[data-ready=true]")).toBeVisible();
});

test("B-57 a new asset that the filters would hide is shown on the map", async ({ page }) => {
  const name = unique("أصل خارج التصفية");
  await signIn(page, `/assets?status=good&q=${encodeURIComponent("حديقة")}`);
  await openRegister(page, name, "خارج الخدمة");
  await saveForm(page).click();
  await expect(details(page)).toContainText(name);
  const [stored] = await assetsNamed(name);
  await expect(page.locator(`[data-asset-id="${stored!.id}"]`)).toBeVisible();
});

test("B-58 dashboard: a category added elsewhere has its name after returning to the page", async ({
  page,
}) => {
  await signIn(page, "/dashboard", "e2e.viewer");
  await expect(page.getByRole("listitem").first()).toBeVisible();
  const c = await scratchCategory();
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByRole("listitem").filter({ hasText: c.nameAr })).toBeVisible();
});

test("B-59 names of 100 characters are accepted when one of them is an emoji", async ({ page }) => {
  const tag = Date.now().toString(36);
  const long = `${tag}${"n".repeat(98 - tag.length)}😀Z`; // 100 characters, 101 UTF-16 units
  await signIn(page, "/categories");
  await page.getByLabel("الاسم العربي").fill(`تصنيف ${tag}`);
  await page.getByLabel("الاسم الإنجليزي").fill(long);
  await save(page).click();
  await expect(row(page, long)).toBeVisible();
  cats.push(
    await asAdmin(async (api) => {
      const all = (await (await api.get("/api/categories")).json()) as {
        id: string;
        nameEn: string;
      }[];
      return all.find((x) => x.nameEn === long)!.id;
    }),
  );
  await page.getByLabel("الاسم العربي").fill("ن".repeat(101));
  await page.getByLabel("الاسم الإنجليزي").fill(`E ${tag}`);
  await save(page).click();
  await expect(page.getByText("الاسم أطول من 100 حرف.")).toBeVisible();

  const user = await createScratchUser();
  await page.getByRole("link", { name: "المستخدمون" }).click();
  await row(page, user.username).getByRole("button", { name: "تعديل" }).click();
  await page.getByLabel("الاسم الكامل").fill(long);
  await save(page).click();
  await expect(row(page, user.username)).toContainText(long);
});

test("B-60 / AC-02.9 a username with a space at its start is refused", async ({ page }) => {
  let sent = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().endsWith("/api/users")) sent++;
  });
  await signIn(page, "/users");
  await page.getByLabel("اسم المستخدم").fill(` u.${Date.now().toString(36)}`);
  await page.getByLabel("الاسم الكامل").fill("مستخدم تجريبي");
  await page.getByLabel("كلمة المرور").fill(E2E_PASSWORD);
  await save(page).click();
  await expect(page.getByLabel("اسم المستخدم")).toHaveAttribute("aria-invalid", "true");
  expect(sent).toBe(0);
});

for (const path of ["/users", "/categories"])
  test(`B-61 / AC-13.2 ${path}: messages already shown follow the language`, async ({ page }) => {
    await signIn(page, path);
    await save(page).click();
    await expect(page.locator("form").getByText("هذا الحقل مطلوب").first()).toBeVisible();
    await page.getByRole("button", { name: /^English/ }).click();
    await expect(page.locator("form").getByText("This field is required").first()).toBeVisible();
    await expect(page.locator("form").getByText("هذا الحقل مطلوب")).toHaveCount(0);
  });

/** Follow-up cases from the review of the fixes themselves (Codex, 2026-12-23). */
const PNG = {
  name: "p.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};
/** The server gets the next `times` matching requests, the page never gets the answers. */
async function loseAnswers(page: Page, url: string, method: string, times = 1) {
  await page.route(url, async (route) => {
    if (route.request().method() !== method || times <= 0) return route.fallback();
    times--;
    await route.fetch();
    await route.abort("connectionfailed");
  });
}

test("B-44 a change made after a lost answer survives the end of the session", async ({ page }) => {
  skipOnFirefox("route.fetch() hangs over BiDi, which does not expose the request body");
  const name = unique("قبل انتهاء الجلسة");
  const changed = unique("بعد انتهاء الجلسة");
  await signIn(page, "/assets");
  await loseAnswers(page, "**/api/assets", "POST");
  const f = await openRegister(page, name);
  await saveForm(page).click();
  await expect(f.getByRole("alert")).toContainText("لم يُحفظ");
  await f.getByLabel("اسم الأصل").fill(changed);
  await page.context().clearCookies();
  await saveForm(page).click();
  await expect(page).toHaveURL(/\/signin/);
  await fillSignIn(page, "e2e.admin");
  await saveForm(page).click();
  await expect(details(page)).toContainText(changed);
  expect(await assetsNamed(name)).toHaveLength(0);
  expect(await assetsNamed(changed)).toHaveLength(1);
});

test("B-44 going back to the first values after two lost answers stores the first values", async ({
  page,
}) => {
  skipOnFirefox("route.fetch() hangs over BiDi, which does not expose the request body");
  const name = unique("القيمة الأولى");
  const changed = unique("القيمة الثانية");
  await signIn(page, "/assets");
  await loseAnswers(page, "**/api/assets", "POST");
  await loseAnswers(page, "**/api/assets/*", "PATCH");
  const f = await openRegister(page, name);
  await saveForm(page).click();
  await expect(f.getByRole("alert")).toContainText("لم يُحفظ");
  await f.getByLabel("اسم الأصل").fill(changed);
  await f.locator("input[type=file]").first().setInputFiles(PNG);
  await saveForm(page).click();
  await expect.poll(async () => (await assetsNamed(changed)).length).toBe(1);
  await expect(saveForm(page)).toBeEnabled();
  await f.getByLabel("اسم الأصل").fill(name);
  await f.getByRole("button", { name: "إزالة الصورة" }).click();
  await saveForm(page).click();
  await expect(f.getByRole("alert")).toContainText("عدّل مستخدم آخر");
  await saveForm(page).click();
  await expect(details(page)).toContainText(name);
  const [stored] = await assetsNamed(name);
  expect((await assetDetail(stored!.id)).hasPhoto).toBe(false);
});

test("B-44 a registration that never reached the server is stored once, with one write", async ({
  page,
}) => {
  const name = unique("محاولة لم تصل");
  await signIn(page, "/assets");
  let blocked = true;
  await page.route("**/api/assets", (route) =>
    route.request().method() === "POST" && blocked
      ? route.abort("connectionfailed")
      : route.fallback(),
  );
  const f = await openRegister(page, name);
  await saveForm(page).click();
  await expect(f.getByRole("alert")).toContainText("لم يُحفظ");
  blocked = false;
  await f.locator("input[type=file]").first().setInputFiles(PNG);
  await saveForm(page).click();
  await expect(details(page)).toContainText(name);
  const [stored] = await assetsNamed(name);
  expect(await assetDetail(stored!.id)).toMatchObject({ version: 1, hasPhoto: true });
});

test("B-46 a tab that is still asking who is signed in does not show the previous user", async ({
  page,
}) => {
  skipOnFirefox("route.fetch() hangs over BiDi, which does not expose the request body");
  const next = await createScratchUser("admin");
  await signIn(page, "/dashboard");
  const other = await page.context().newPage();
  await blankTiles(other);
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  let asked = () => {};
  const started = new Promise<void>((resolve) => (asked = resolve));
  let first = true;
  await other.route("**/api/auth/me", async (route) => {
    if (!first) return route.continue();
    first = false;
    const old = await route.fetch();
    asked();
    await gate;
    await route.fulfill({ response: old }).catch(() => {});
  });
  await other.goto("/dashboard");
  await started;
  await page.getByRole("button", { name: "تسجيل الخروج" }).click();
  await expect(page).toHaveURL(/\/signin/);
  await fillSignIn(page, next.username);
  await expect(page).not.toHaveURL(/\/signin/);
  release();
  await other.waitForTimeout(700);
  // It asked again: either during the sign-out (sign-in page) or after it (the new user).
  const signOut = other.getByRole("button", { name: "تسجيل الخروج" });
  await expect(signOut.or(other.getByLabel("اسم المستخدم"))).toBeVisible();
  if (await signOut.isVisible())
    await expect(other.locator("header")).toContainText(`حساب تجريبي ${next.username}`);
  else await expect(other).toHaveURL(/\/signin/);
});

test("B-46 signing out after the session had ended also closes the other tabs", async ({
  page,
}) => {
  await signIn(page, "/users");
  await expect(row(page, "e2e.viewer")).toBeVisible();
  const other = await page.context().newPage();
  await blankTiles(other);
  await other.goto("/dashboard");
  await expect(other.getByRole("button", { name: "تسجيل الخروج" })).toBeVisible();
  await page.context().clearCookies();
  await other.getByRole("button", { name: "تسجيل الخروج" }).click();
  await expect(other).toHaveURL(/\/signin/);
  await expect(page).toHaveURL(/\/signin/);
});

test("B-47 an open form closes when the Administrator was made Viewer", async ({ page }) => {
  const demoted = await createScratchUser("admin");
  await signIn(page, "/assets", demoted.username);
  await openRegister(page, unique("بعد تغيير الدور"));
  await asAdmin((api) =>
    api.patch(`/api/users/${demoted.id}`, { data: { role: "viewer", version: demoted.version } }),
  );
  await saveForm(page).click();
  await expect(form(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "تسجيل أصل" })).toHaveCount(0);
});

test("B-53 Back wins over a search that was still waiting", async ({ page }) => {
  test.skip(isPhone(page), "the details sheet covers the navigation on the phone size");
  const c = await scratchCategory();
  const a = await apiAsset(unique("جسر الرجوع"), c.id, 24.93456, 46.53456);
  const q = encodeURIComponent(a.name);
  await signIn(page, `/assets?q=${q}&asset=${a.id}`);
  await expect(details(page)).toContainText(a.name);
  await page.getByRole("link", { name: "الأصول" }).click();
  await expect(page).toHaveURL(/\/assets$/);
  await expect(page.locator("[data-ready=true]")).toBeVisible();
  await page.evaluate((text) => {
    const el = document.querySelector("input[type=search]")!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    setTimeout(() => history.back(), 30);
  }, a.name);
  await expect(page).toHaveURL(/asset=/);
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/asset=/);
  await expect(page.getByRole("searchbox")).toHaveValue(a.name);
});

test("B-58 dashboard: names that are older than the counts are read again", async ({ page }) => {
  skipOnFirefox("route.fetch() hangs over BiDi, which does not expose the request body");
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  let asked = () => {};
  const started = new Promise<void>((resolve) => (asked = resolve));
  let first = true;
  await page.route("**/api/categories", async (route) => {
    if (!first) return route.continue();
    first = false;
    const old = await route.fetch();
    asked();
    await gate;
    await route.fulfill({ response: old });
  });
  await signIn(page, "/dashboard");
  await started;
  const c = await scratchCategory();
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
  await page.waitForTimeout(400);
  release();
  await expect(page.getByRole("listitem").filter({ hasText: c.nameAr })).toBeVisible();
});
