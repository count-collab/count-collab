import { expect, test } from "@playwright/test";
import { inArray } from "drizzle-orm";
import { db } from "../src/lib/db";
import { counters, dashboards } from "../src/lib/db/schema";
import { deleteCounters } from "./auth-helpers";

test("searches public counters and dashboards together", async ({ page }) => {
  const term = `browse${Math.random().toString(16).slice(2, 10)}`;
  const counterRows = await db
    .insert(counters)
    .values([
      { title: `${term} counter` },
      { title: `${term} hidden`, isPublic: 0, visibilityMode: "private" },
    ])
    .returning({ id: counters.id });
  const dashboardRows = await db
    .insert(dashboards)
    .values([
      { title: `${term} board` },
      { title: `${term} secret`, visibilityMode: "private" },
    ])
    .returning({ id: dashboards.id });

  try {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/browse");
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });
    const main = page.getByRole("main");
    await main.getByRole("searchbox").fill(term);
    await expect(page).toHaveURL(`/browse?q=${term}`);
    await expect(
      main.getByRole("link", { name: `${term} counter` }),
    ).toBeVisible();
    await expect(main.getByRole("link", { name: `${term} board` })).toBeVisible();
    await expect(main.getByText(`${term} hidden`)).toHaveCount(0);
    await expect(main.getByText(`${term} secret`)).toHaveCount(0);
    await expect(main.getByRole("button", { name: /Add one/ })).toHaveCount(0);

    await main
      .getByRole("navigation", { name: "Type" })
      .getByRole("link", { name: "Dashboards" })
      .click();
    await expect(page).toHaveURL(`/browse?type=dashboards&q=${term}`);
    await expect(
      main.getByRole("link", { name: `${term} counter` }),
    ).toHaveCount(0);
    await expect(main.getByRole("link", { name: `${term} board` })).toBeVisible();

    await main.getByRole("searchbox").fill(`${term} nothing`);
    await main.getByRole("link", { name: "Clear search" }).click();
    await expect(page).toHaveURL("/browse?type=dashboards");
    await expect(main.getByRole("searchbox")).toHaveValue("");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  } finally {
    await deleteCounters(counterRows.map((row) => row.id));
    await db.delete(dashboards).where(
      inArray(
        dashboards.id,
        dashboardRows.map((row) => row.id),
      ),
    );
  }
});
