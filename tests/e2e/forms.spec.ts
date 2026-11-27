import { expect, test } from "@playwright/test";

test.describe("enquiry forms through the UI", () => {
  test("QA-013: client validation shows an accessible error summary", async ({ page }) => {
    await page.goto("/enquiry/general");
    await page.getByRole("button", { name: "Send enquiry" }).click();
    await expect(page.getByRole("alert").first()).toContainText("Please correct the highlighted fields");
    await expect(page.getByLabel("Full name")).toHaveAttribute("aria-invalid", "true");
  });

  test("QA-012: a valid general enquiry is saved and shows a genuine reference", async ({ page }) => {
    await page.goto("/enquiry/general");
    await page.getByLabel("Full name").fill("Playwright Tester");
    await page.getByRole("textbox", { name: "Email", exact: true }).fill(`e2e+${Date.now()}@example.com`);
    await page.getByLabel("Phone number").fill("9876501234");
    await page.getByLabel("Your city").fill("Bengaluru");
    await page.getByLabel("Nature of enquiry").selectOption("Feedback");
    await page.getByLabel("Your message").fill("This is an automated end-to-end test enquiry.");
    // Marketing permission is optional and unchecked by default (LG-07).
    await expect(page.getByLabel(/Optional: I would like to receive/)).not.toBeChecked();
    await page.getByLabel(/I have read the/).check();
    await page.getByRole("button", { name: "Send enquiry" }).click();
    await expect(page).toHaveURL(/\/enquiry\/confirmation\?ref=SJB-GE-/);
    await expect(page.getByRole("heading", { name: /your enquiry has been saved/ })).toBeVisible();
  });

  test("forged confirmation links never show success", async ({ page }) => {
    await page.goto("/enquiry/confirmation?ref=SJB-GE-2026-AAAAAA&t=AAAAAAAAAAAAAAAAAAAAAA");
    await expect(page.getByRole("heading", { name: "We could not confirm this enquiry" })).toBeVisible();
  });

  test("careers form requests no documents", async ({ page }) => {
    await page.goto("/enquiry/careers");
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
  });
});
