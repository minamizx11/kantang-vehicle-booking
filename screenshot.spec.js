const { test } = require("@playwright/test");

test.describe("screenshot re-skin verification", () => {
  test("capture home page screenshots", async ({ page }) => {
    const response = await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    console.log("Home page status:", response ? response.status() : "unknown");

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: "screenshot-home-desktop.png", fullPage: true });
    console.log("Saved screenshot-home-desktop.png");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: "screenshot-home-mobile.png", fullPage: true });
    console.log("Saved screenshot-home-mobile.png");
  });

  test("capture admin page screenshots", async ({ page }) => {
    const response = await page.goto("http://localhost:3000/admin", { waitUntil: "networkidle" });
    console.log("Admin page status:", response ? response.status() : "unknown");
    console.log("Admin page URL:", page.url());

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: "screenshot-admin-desktop.png", fullPage: true });
    console.log("Saved screenshot-admin-desktop.png");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: "screenshot-admin-mobile.png", fullPage: true });
    console.log("Saved screenshot-admin-mobile.png");
  });
});
