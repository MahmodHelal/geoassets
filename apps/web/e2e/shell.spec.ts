import { expect, type Page } from "@playwright/test";
import { test } from "./test.ts";
import { E2E_PASSWORD } from "./env.ts";
import { evidence, langs, useLanguage } from "./support.ts";

/** T-16 — F-01: AC-01.1–01.6; DS D-01, D-02. */
async function signIn(page: Page, username: string, password = E2E_PASSWORD) {
  await page.getByLabel(/اسم المستخدم|Username/).fill(username);
  await page.getByLabel(/كلمة المرور|Password/).fill(password);
  await page.getByRole("button", { name: /^(دخول|Sign in)$/ }).click();
}
const nav = (page: Page) =>
  page.getByRole("navigation", { name: /التنقل الرئيسي|Main navigation/ });

test("AC-01.1 a protected URL while signed out → sign-in → back to that URL after sign-in", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/signin\?next=%2Fdashboard/);
  await signIn(page, "e2e.viewer");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("AC-01.2 admin sees Assets, Dashboard, Categories and Users; name and role shown", async ({
  page,
}) => {
  await page.goto("/");
  await signIn(page, "e2e.admin");
  await expect(page).toHaveURL(/\/assets$/);
  await expect(nav(page).getByRole("link")).toHaveText([
    "الأصول",
    "لوحة المؤشرات",
    "التصنيفات",
    "المستخدمون",
  ]);
  await expect(nav(page).getByRole("link", { name: "الأصول" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByText("مدير الاختبار")).toBeVisible();
  await expect(page.getByText("مدير النظام", { exact: true })).toBeVisible();
});

test("AC-01.3 viewer sees no Categories or Users; a direct visit is refused", async ({ page }) => {
  await page.goto("/");
  await signIn(page, "e2e.viewer");
  await expect(nav(page).getByRole("link")).toHaveText(["الأصول", "لوحة المؤشرات"]);
  await page.goto("/users");
  await expect(page.getByText("ليست لديك صلاحية لهذا الإجراء.")).toBeVisible();
});

test("AC-01.4 wrong password and unknown user give the same generic message", async ({ page }) => {
  await page.goto("/signin");
  await signIn(page, "e2e.admin", "Wrong-Password-99");
  await expect(page.getByRole("alert")).toHaveText("اسم المستخدم أو كلمة المرور غير صحيحة.");
  await signIn(page, "nobody.here", "Wrong-Password-99");
  await expect(page.getByRole("alert")).toHaveText("اسم المستخدم أو كلمة المرور غير صحيحة.");
  await expect(page.getByLabel("كلمة المرور")).toHaveValue("");
  await expect(page.getByLabel("اسم المستخدم")).toHaveValue("nobody.here");
});

test("AC-01.5 a deactivated account is told so", async ({ page }) => {
  await page.goto("/signin");
  await signIn(page, "e2e.inactive");
  await expect(page.getByRole("alert")).toHaveText("هذا الحساب موقوف. تواصل مع مدير النظام.");
});

test("empty fields are refused in the form, with the error linked to the field", async ({
  page,
}) => {
  await page.goto("/signin");
  await page.getByRole("button", { name: "دخول" }).click();
  await expect(page.getByLabel("اسم المستخدم")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("اسم المستخدم")).toHaveAccessibleDescription("هذا الحقل مطلوب.");
  await expect(page.getByLabel("اسم المستخدم")).toBeFocused();
});

test("AC-01.6 sign-out returns to sign-in and the session no longer works", async ({ page }) => {
  await page.goto("/");
  await signIn(page, "e2e.admin");
  await expect(page).toHaveURL(/\/assets$/);
  await page.getByRole("button", { name: /تسجيل الخروج/ }).click();
  await expect(page).toHaveURL(/\/signin/);
  await page.goto("/assets");
  await expect(page).toHaveURL(/\/signin\?next=%2Fassets/);
});

test("keyboard only: sign in with Tab and Enter", async ({ page }) => {
  await page.goto("/signin");
  await page.getByLabel("اسم المستخدم").focus();
  await page.keyboard.type("e2e.viewer");
  await page.keyboard.press("Tab");
  await page.keyboard.type(E2E_PASSWORD);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/assets$/);
});

test("the language can be switched before signing in and stays after", async ({ page }) => {
  await page.goto("/signin");
  await page.getByRole("button", { name: "تغيير اللغة إلى الإنجليزية" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await signIn(page, "e2e.admin");
  await expect(nav(page).getByRole("link")).toHaveText([
    "Assets",
    "Dashboard",
    "Categories",
    "Users",
  ]);
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

for (const lang of langs) {
  test(`screenshots in ${lang}: sign-in and shell`, async ({ page }, info) => {
    await useLanguage(page, lang);
    await page.goto("/signin");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await evidence(page, info, "T-16", "signin", lang);
    await signIn(page, "e2e.admin");
    await expect(page).toHaveURL(/\/assets$/);
    await evidence(page, info, "T-16", "shell-admin", lang);
  });
}

test("PS §11 data-ready marks sign-in, assets (list and every marker) and dashboard as usable", async ({
  page,
}) => {
  await page.goto("/signin");
  await expect(page.locator("main[data-ready=true]")).toBeVisible();
  await page.getByLabel("اسم المستخدم").fill("e2e.viewer");
  await page.getByLabel("كلمة المرور").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "دخول" }).click();
  await expect(page.locator("[data-ready=true]")).toHaveCount(1);
  await expect(page.getByTestId("result-count")).not.toHaveText("");
  await page.getByRole("searchbox").fill("لا يوجد شيء بهذا الاسم");
  await expect(page.locator("[data-ready=true]")).toHaveCount(1); // an empty result is usable too
  await page.getByRole("link", { name: "لوحة المؤشرات" }).click();
  await expect(page.locator("[data-ready=true]")).toContainText("إجمالي الأصول");
});
