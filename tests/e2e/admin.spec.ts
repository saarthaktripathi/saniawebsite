import { expect, test } from "@playwright/test";

/**
 * Admin console smoke test. Needs a Super Admin in the target database:
 *   E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD (CI creates one with `npm run admin:create`).
 * Regression guard: a prerendered /admin/login had every script blocked by the nonce CSP in
 * production, so the form never hydrated. This test signs in through the real UI.
 */
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

const MODULES = [
  "/admin/enquiries",
  "/admin/applications",
  "/admin/verticals",
  "/admin/content",
  "/admin/content/faqs",
  "/admin/content/insights",
  "/admin/registry/locations",
  "/admin/registry/contacts",
  "/admin/registry/platforms",
  "/admin/registry/social",
  "/admin/departments",
  "/admin/users",
  "/admin/privacy",
  "/admin/notifications",
  "/admin/audit",
  "/admin/settings",
  "/admin/security",
];

test("admin: sign in through the UI and open every module without script errors", async ({ page, isMobile }) => {
  test.skip(!email || !password, "E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD not set");
  test.skip(isMobile, "desktop admin flow");
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin(\/security\?mfa=required)?$/);

  for (const path of MODULES) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
  }
  expect(errors).toEqual([]);
});
