import { expect, test } from "@playwright/test";

const VERTICALS = ["talent-solutions", "one-day-hiring", "payroll-solutions", "global-placements", "educational-services", "skill-academy", "job-mitra"];
const VERTICAL_NAMES = ["Sania Talent Solutions", "Sania One Day Hiring", "Sania Payroll Solutions", "Sania Global Placements", "Sania Educational Services", "Sania Skill Academy", "Sania Job Mitra"];

test.describe("QA-001/002: homepage, verticals and nested breadcrumbs", () => {
  test("homepage shows brand positioning, the seven verticals and working CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Empowering Jobs\. Enabling Growth\./);
    await expect(page.getByRole("img", { name: "Sania Job Bowl" }).first()).toBeVisible();
    for (const v of VERTICAL_NAMES) await expect(page.getByRole("link", { name: v }).first()).toBeAttached();
    await page.getByRole("link", { name: "Submit a Hiring Requirement" }).first().click();
    await expect(page).toHaveURL(/\/enquiry\/talent-solutions$/);
  });

  for (const v of VERTICALS) {
    test(`vertical ${v} renders with breadcrumb, status and local navigation`, async ({ page }) => {
      const res = await page.goto(`/verticals/${v}`);
      expect(res?.status()).toBe(200);
      const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
      await expect(crumbs.getByRole("link", { name: "Verticals" })).toBeVisible();
      await expect(page.getByText(/Status:/).first()).toBeAttached();
      await expect(page.getByRole("navigation", { name: / pages$/ }).getByRole("link").first()).toBeAttached();
    });
  }

  test("nested page links back to its parent and marks the current page", async ({ page }) => {
    await page.goto("/verticals/payroll-solutions/statutory-responsibility");
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("link", { name: "Sania Payroll Solutions" })).toHaveAttribute("href", "/verticals/payroll-solutions");
    await expect(page.locator('[aria-current="page"]').first()).toBeAttached();
  });
});

test("QA-004: stakeholder selector routes each audience to a relevant journey", async ({ page }) => {
  await page.goto("/");
  const group = page.getByRole("radiogroup", { name: "I am a…" });
  await group.getByRole("radio", { name: "Franchise applicant" }).click();
  await expect(page.getByRole("link", { name: "Register franchise interest" })).toHaveAttribute("href", "/enquiry/partners/job-mitra-franchise");
  await group.getByRole("radio", { name: "Student" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: "Institution" })).toHaveAttribute("aria-checked", "true");
});

test("QA-005: unreleased platforms show truthful status and a usable fallback, never a login", async ({ page }) => {
  await page.goto("/platforms/employer-services");
  await expect(page.getByText(/Planned/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /log ?in|sign ?in|download/i })).toHaveCount(0);
  await page.getByRole("link", { name: "Submit a hiring requirement" }).first().click();
  await expect(page).toHaveURL(/\/enquiry\/talent-solutions$/);
});

test("legacy URLs redirect and unknown pages return a helpful 404", async ({ page }) => {
  await page.goto("/cookies");
  await expect(page).toHaveURL(/\/privacy\/cookies$/);
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We could not find that page" })).toBeVisible();
});

test("mobile navigation opens, closes with Escape and reaches a vertical", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const dialog = page.getByRole("dialog", { name: "Site menu" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  await dialog.getByText("Verticals", { exact: true }).click();
  await dialog.getByRole("link", { name: "Sania Job Mitra" }).click();
  await expect(page).toHaveURL(/\/verticals\/job-mitra$/);
});

test.describe("location discovery", () => {
  test("QA-006/008: manual search with no verified city shows a truthful no-service fallback", async ({ page }) => {
    await page.goto("/locations");
    await page.getByLabel("City name").fill("Pune");
    await expect(page.getByText(/No cities have been verified|No verified Sania service is listed/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Send a general enquiry" }).first()).toBeVisible();
  });

  test("QA-007: without GPS permission the manual search remains usable", async ({ page, context }) => {
    await context.clearPermissions();
    await page.goto("/locations");
    await expect(page.getByLabel("City name")).toBeEditable();
  });

  test("QA-009/011: unverified cities, offices and hubs are not published", async ({ page }) => {
    expect((await page.goto("/locations/bengaluru"))?.status()).toBe(404);
    await page.goto("/offices");
    await expect(page.getByText("No offices have been verified for publication yet")).toBeVisible();
    await page.goto("/job-mitra/locations");
    await expect(page.getByText("No Job Mitra hubs are authorized and active yet")).toBeVisible();
  });
});
