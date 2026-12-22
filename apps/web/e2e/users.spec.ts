import { expect, type Browser, type Page } from "@playwright/test";
import { test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import { adminApi, blankTiles, createScratchUser, ensureAssets } from "./fixtures.ts";
import { evidence, langs, useLanguage } from "./support.ts";

/** T-23 — F-02: AC-02.1–02.9, BRL-03–05, BRL-23; DS D-11. */
test.beforeAll(ensureAssets);

const NEW_PASSWORD = "E2e-Local-Test-Pass-2"; // test value for the local test database only

async function signIn(page: Page, user = "e2e.admin", password = E2E_PASSWORD, next = "/users") {
  await blankTiles(page);
  await page.goto(`/signin?next=${encodeURIComponent(next)}`);
  await page.getByLabel(/اسم المستخدم|Username/).fill(user);
  await page.getByLabel(/كلمة المرور|Password/).fill(password);
  await page.getByRole("button", { name: /^(دخول|Sign in)$/ }).click();
}
async function freshPage(browser: Browser) {
  const ctx = await browser.newContext();
  return { ctx, page: await ctx.newPage() };
}
const row = (page: Page, username: string) => page.getByRole("row").filter({ hasText: username });
const form = (page: Page) => page.getByRole("region", { name: /إضافة مستخدم|تعديل مستخدم/ });
const save = (page: Page) => page.getByRole("button", { name: "حفظ", exact: true });
const toastText = (page: Page, text: string) => page.locator("[aria-live=polite]").getByText(text);

// Screenshots first, before other tests add scratch accounts.
for (const lang of langs) {
  test(`screenshots in ${lang}`, async ({ page }, info) => {
    await useLanguage(page, lang);
    await signIn(page);
    await expect(row(page, "e2e.viewer")).toBeVisible();
    await evidence(page, info, "T-23", "users", lang);
    await row(page, "e2e.admin")
      .getByRole("button", { name: /^(تعديل|Edit)$/ })
      .click();
    await expect(page.getByLabel(/الاسم الكامل|Full name/)).toHaveValue("مدير الاختبار");
    await evidence(page, info, "T-23", "users-edit-self", lang);
  });
}

test("table: username, full name, role and state; no delete action anywhere (AC-02.6)", async ({
  page,
}) => {
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "المستخدمون" })).toBeVisible();
  await expect(row(page, "e2e.viewer")).toContainText("Viewer Test");
  await expect(row(page, "e2e.viewer")).toContainText("مستخدم الاستعراض");
  await expect(row(page, "e2e.viewer")).toContainText("نشط");
  await expect(row(page, "e2e.inactive")).toContainText("موقوف");
  await expect(row(page, "e2e.inactive").getByRole("button", { name: "تفعيل" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "حذف" })).toHaveCount(0);
});

test("AC-02.1 create a Viewer, who can then sign in with that role", async ({ page, browser }) => {
  const username = `e2e.new${Date.now().toString(36)}`;
  await signIn(page);
  await form(page).getByLabel("اسم المستخدم").fill(username);
  await form(page).getByLabel("الاسم الكامل").fill("مستخدم جديد تجريبي");
  await form(page).getByLabel("الدور").selectOption("viewer");
  await form(page).getByLabel("كلمة المرور").fill(E2E_PASSWORD);
  await save(page).click();
  await expect(toastText(page, "تم حفظ المستخدم")).toBeVisible();
  await expect(row(page, username)).toContainText("مستخدم الاستعراض");

  const other = await freshPage(browser);
  await signIn(other.page, username.toUpperCase(), E2E_PASSWORD, "/assets"); // case-insensitive (BRL-23)
  await expect(other.page.getByText("مستخدم جديد تجريبي")).toBeVisible();
  await expect(other.page.getByRole("link", { name: "المستخدمون" })).toHaveCount(0);
  await other.ctx.close();
});

test("AC-02.9 username and full-name rules: refused with the reason, nothing saved", async ({
  page,
}) => {
  await signIn(page);
  const username = form(page).getByLabel("اسم المستخدم");
  await expect(page.getByText("3–30 حرفًا: حروف إنجليزية وأرقام و . - _")).toBeVisible();
  for (const bad of ["ab", "a".repeat(31), "with space", "مستخدم"]) {
    await username.fill(bad);
    await form(page).getByLabel("الاسم الكامل").fill("اسم");
    await form(page).getByLabel("كلمة المرور").fill(E2E_PASSWORD);
    await save(page).click();
    await expect(username).toHaveAttribute("aria-invalid", "true");
    await expect(username).toBeFocused();
  }
  await username.fill("E2E.Viewer"); // differs only in letter case
  await save(page).click();
  await expect(
    page.getByText("اسم المستخدم مستخدم بالفعل (لا فرق بين الأحرف الكبيرة والصغيرة)."),
  ).toBeVisible();
  await username.fill(`ok.${Date.now().toString(36)}`);
  await form(page).getByLabel("الاسم الكامل").fill("ا".repeat(101));
  await save(page).click();
  await expect(form(page).getByLabel("الاسم الكامل")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("الاسم الكامل أطول من 100 حرف.")).toBeVisible();
});

test("AC-02.2 deactivate: the user's open session goes to sign-in at the next action; activate again", async ({
  page,
  browser,
}) => {
  const u = await createScratchUser();
  const other = await freshPage(browser);
  await signIn(other.page, u.username, E2E_PASSWORD, "/assets");
  await expect(other.page.getByText(u.fullName)).toBeVisible();

  await signIn(page);
  await row(page, u.username).getByRole("button", { name: "إيقاف" }).click();
  await expect(toastText(page, "تم حفظ المستخدم")).toBeVisible();
  await expect(row(page, u.username)).toContainText("موقوف");

  await other.page.getByRole("link", { name: "لوحة المؤشرات" }).click();
  await expect(other.page).toHaveURL(/\/signin/);
  await other.ctx.close();

  await row(page, u.username).getByRole("button", { name: "تفعيل" }).click();
  await expect(row(page, u.username)).toContainText("نشط");
});

test("AC-02.2 edit full name and role", async ({ page }) => {
  const u = await createScratchUser();
  await signIn(page);
  await row(page, u.username).getByRole("button", { name: "تعديل" }).click();
  await expect(form(page).getByLabel("اسم المستخدم")).toBeDisabled();
  await expect(page.getByText("لا يتغير اسم المستخدم بعد الإنشاء")).toBeVisible();
  await form(page).getByLabel("الاسم الكامل").fill(`${u.fullName} معدّل`);
  await form(page).getByLabel("الدور").selectOption("admin");
  await save(page).click();
  await expect(toastText(page, "تم حفظ المستخدم")).toBeVisible();
  await expect(row(page, u.username)).toContainText(`${u.fullName} معدّل`);
  await expect(row(page, u.username)).toContainText("مدير النظام");
  // a second active admin exists now; demote it back so the run keeps one active admin per test
  await row(page, u.username).getByRole("button", { name: "تعديل" }).click();
  await form(page).getByLabel("الدور").selectOption("viewer");
  await save(page).click();
  await expect(row(page, u.username)).toContainText("مستخدم الاستعراض");
});

test("AC-02.3 reset another user's password: the old one stops working, the new one works", async ({
  page,
  browser,
}) => {
  const u = await createScratchUser();
  await signIn(page);
  await row(page, u.username).getByRole("button", { name: "تعديل" }).click();
  await form(page).getByLabel("كلمة المرور الجديدة").fill(NEW_PASSWORD);
  await save(page).click();
  await expect(toastText(page, "تم تعيين كلمة المرور الجديدة")).toBeVisible();

  const api = await adminApi();
  const oldLogin = await api.post("/api/auth/login", {
    data: { username: u.username, password: E2E_PASSWORD },
  });
  expect(oldLogin.status()).toBe(401);
  await api.dispose();
  const other = await freshPage(browser);
  await signIn(other.page, u.username, NEW_PASSWORD, "/assets");
  await expect(other.page.getByText(u.fullName)).toBeVisible();
  await other.ctx.close();
});

test("AC-02.4 / AC-02.5 own account: role and deactivate disabled with the reason, no password field", async ({
  page,
}) => {
  await signIn(page);
  const own = row(page, "e2e.admin");
  await expect(own.getByRole("button", { name: "إيقاف" })).toBeDisabled();
  await expect(own).toContainText("لا يمكنك إيقاف حسابك أو تغيير دورك");
  await own.getByRole("button", { name: "تعديل" }).click();
  await expect(form(page).getByLabel("الدور")).toBeDisabled();
  await expect(form(page).getByLabel(/كلمة المرور/)).toHaveCount(0);
  await form(page).getByLabel("الاسم الكامل").fill("مدير الاختبار");
  await save(page).click();
  await expect(toastText(page, "تم حفظ المستخدم")).toBeVisible();
});

test("AC-02.7 Viewer: no Users link and the screen refuses", async ({ page }) => {
  await signIn(page, "e2e.viewer");
  await expect(page.getByText("ليست لديك صلاحية لهذا الإجراء.")).toBeVisible();
  await expect(page.getByRole("link", { name: "المستخدمون" })).toHaveCount(0);
});
