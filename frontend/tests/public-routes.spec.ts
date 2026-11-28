import { expect, test } from "@playwright/test";

const routes = [
  "/", "/services", "/emergency", "/assistant", "/helplines", "/agencies",
  "/lawyers", "/legal-aid", "/document-analyzer", "/anonymous", "/rights",
  "/about", "/resources", "/privacy", "/terms", "/disclaimer"
];

test("every public route renders a page", async ({ page }) => {
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Internal Server Error");
  }
});

test("emergency fallback remains accessible and user initiated", async ({ page }) => {
  await page.goto("/emergency");
  await expect(page.getByRole("link", { name: "112" })).toHaveAttribute("href", "tel:112");
  await expect(page.getByText(/does not contact emergency services/i)).toBeVisible();
});

test("lawyer directory shows an honest empty state", async ({ page }) => {
  await page.goto("/lawyers");
  await expect(page.getByText("No verified individual profiles are listed")).toBeVisible();
  await expect(page.getByRole("link", { name: /NALSA official website/i })).toHaveAttribute("href", "https://nalsa.gov.in/");
});

test("mobile navigation opens and stays within the viewport", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile-only responsive assertion.");
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  const width = await page.locator("body").evaluate(element => element.scrollWidth);
  const viewport = await page.locator("body").evaluate(element => element.clientWidth);
  expect(width).toBeLessThanOrEqual(viewport + 1);
});

test("language selector switches the main navigation labels", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Language").selectOption("hi");
  const mobileMenu = page.getByRole("button", { name: "Open navigation menu" });
  if (await mobileMenu.isVisible()) await mobileMenu.click();
  await expect(page.getByRole("navigation")).toContainText("कानूनी सेवाएँ");
});

test("admin dashboard rejects unauthenticated access", async ({ page }) => {
  await page.goto("/admin/dashboard");
  await expect(page.getByRole("heading", { name: "Administrator sign in" })).toBeVisible();
});
