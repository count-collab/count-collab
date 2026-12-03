import { expect, test } from "@playwright/test";

test.describe("Homepage", () => {
  test("should display the welcome heading", async ({ page }) => {
    await page.goto("/?landing");

    await expect(
      page.getByRole("heading", { name: "One shared tally, updated live" }),
    ).toBeVisible();
  });

  test("should have a Create Counter link", async ({ page }) => {
    await page.goto("/?landing");

    const createLink = page
      .getByRole("link", { name: /Create a Counter/ })
      .first();
    await expect(createLink).toBeVisible();
    await expect(createLink).toHaveAttribute("href", "/create?type=counter");
  });

  test("should have a Browse Counters link", async ({ page }) => {
    await page.goto("/?landing");

    const browseLink = page
      .getByRole("link", { name: "Browse Counters" })
      .first();
    await expect(browseLink).toBeVisible();
    await expect(browseLink).toHaveAttribute("href", "/counters");
  });
});
