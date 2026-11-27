import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/verticals/one-day-hiring", "/verticals/job-mitra/franchise-eligibility", "/partnerships/corporate", "/platforms/campus-network", "/enquiry/talent-solutions", "/locations", "/privacy-policy", "/contact"];
const WIDTHS = [360, 390, 768, 1024, 1440, 1920];

test.describe("QA-031: no horizontal overflow from 360 to 1920 px", () => {
  for (const path of PAGES) {
    test(`overflow ${path}`, async ({ page, isMobile }) => {
      test.skip(isMobile, "width sweep runs on the desktop project");
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }
});

test.describe("QA-032: automated WCAG 2.2 AA checks", () => {
  for (const path of PAGES) {
    test(`axe ${path}`, async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
    });
  }

  test("keyboard: skip link moves focus to main content", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop keyboard");
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
  });
});

test("SEO: unique title, canonical, structured data and noindex while in preview", async ({ page }) => {
  await page.goto("/verticals/skill-academy");
  await expect(page).toHaveTitle(/Sania Skill Academy/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/verticals\/skill-academy$/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('script[type="application/ld+json"]').first()).toBeAttached();
});
