import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = ["/", "/about", "/cafe", "/events", "/community", "/gallery"];

for (const route of [...routes, "/admin/login"]) {
  test(`${route} has no detectable WCAG A/AA violations`, async ({ page }) => {
    await page.goto(route);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target.join(" ")) }))).toEqual([]);
  });
}

for (const route of routes) {
  test(`${route} renders every image without overflowing`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const image of await page.locator("main img").all()) {
      await image.scrollIntoViewIfNeeded();
      // Broken images finish loading with a natural width of zero.
      await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0), { message: `${await image.getAttribute("alt")} should load` }).toBe(true);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
}

test("gallery filters, searches, and recovers from an empty result", async ({ page }) => {
  await page.goto("/gallery");
  const photos = page.locator("main figure");
  const total = await photos.count();
  const mutualAid = page.getByRole("button", { name: "Mutual Aid", exact: true });
  await mutualAid.click();
  await expect(mutualAid).toHaveAttribute("aria-pressed", "true");
  expect(await photos.count()).toBeLessThan(total);
  await page.getByLabel("Search the photo archive").fill("no such photograph");
  await expect(photos).toHaveCount(0);
  await page.getByRole("button", { name: "Reset Filters" }).click();
  await expect(photos).toHaveCount(total);
});

test("gallery lightbox takes focus, closes with Escape, and restores focus", async ({ page }) => {
  await page.goto("/gallery");
  const trigger = page.getByRole("button", { name: /^View / }).first();
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Close dialog" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("mobile navigation opens and reaches another page", async ({ page, isMobile }) => {
  test.skip(!isMobile, "The menu button only appears on small screens.");
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation menu" }).click();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Gallery" }).click();
  await expect(page).toHaveURL("/gallery");
});

test("legacy routes redirect to their current pages", async ({ page }) => {
  await page.goto("/archive");
  await expect(page).toHaveURL("/gallery");
});
