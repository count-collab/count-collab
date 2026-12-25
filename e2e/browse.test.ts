import { expect, test } from "@playwright/test";
import { inArray } from "drizzle-orm";
import { db } from "../src/lib/db";
import {
  counters,
  dashboardFollowers,
  dashboardItems,
  dashboards,
} from "../src/lib/db/schema";
import {
  createTestUser,
  deleteCounters,
  deleteUsers,
  newAuthedContext,
} from "./auth-helpers";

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
  await db.insert(dashboardItems).values({
    dashboardId: dashboardRows[0].id,
    counterId: counterRows[0].id,
    positionX: 0,
  });
  const saver = await createTestUser("browse-saver");
  await db
    .insert(dashboardFollowers)
    .values({ dashboardId: dashboardRows[0].id, userId: saver.id });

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
    await expect(main.getByText("1 counter", { exact: true })).toBeVisible();
    await expect(main.getByText("Saved by 1 person")).toBeAttached();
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
    await deleteUsers([saver]);
  }
});

test("switching type does not move the filters", async ({ page }) => {
  for (const width of [320, 390, 1200]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/browse");
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });
    const main = page.getByRole("main");
    const chips = main.getByRole("navigation", { name: "Type" });
    const header = main.locator("header");
    const initial = {
      chips: await chips.boundingBox(),
      header: await header.boundingBox(),
    };

    for (const type of ["Counters", "Dashboards", "All"]) {
      const chip = chips.getByRole("link", { name: type });
      await chip.click();
      await expect(chip).toHaveAttribute("aria-current", "page");
      expect({
        chips: await chips.boundingBox(),
        header: await header.boundingBox(),
      }).toEqual(initial);

      const sort = main.getByRole("navigation", { name: "Sort counters" });
      await expect(sort).toBeVisible({ visible: type === "Counters" });
      if (type === "Counters" && width === 1200) {
        const box = await sort.boundingBox();
        expect(box?.y).toBe(initial.chips?.y);
        expect(box?.height).toBe(initial.chips?.height);
      }
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

test("a live update does not swallow a tap", async ({ browser, page }) => {
  // Someone else, with their own creation limit
  const creator = await createTestUser("live-creator");
  const creatorContext = await newAuthedContext(browser, creator);
  const [target] = await db
    .insert(counters)
    .values({ title: "Live update target" })
    .returning({ id: counters.id });
  const ids = [target.id];

  try {
    await page.goto(`/browse?type=counters&sort=newest`);
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });
    // Room subscriptions need a moment after hydration
    await page.waitForTimeout(1000);

    // Hold the next page's data back until the list has been told to refresh
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(`**/c/${target.id}/**/__data.json*`, async (route) => {
      await held;
      await route.continue();
    });
    await page.getByRole("link", { name: /Live update target/ }).click();
    const created = await creatorContext.request.post("/api/counters", {
      data: { title: "Live update trigger", visibility: "public" },
    });
    expect(created.ok()).toBe(true);
    ids.push((await created.json()).id);
    await page.waitForTimeout(500);
    release();

    await expect(page).toHaveURL(new RegExp(`/c/${target.id}`));
  } finally {
    await creatorContext.close();
    await deleteCounters(ids);
    await deleteUsers([creator]);
  }
});

test("keeps what is typed while results are loading", async ({ page }) => {
  await page.goto("/browse");
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
  // Results for "cof" arrive after more was typed, but before that is searched
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/browse\/__data\.json.*q=cof(&|$)/, async (route) => {
    await held;
    await route.continue();
  });

  const search = page.getByRole("main").getByRole("searchbox");
  await search.fill("cof");
  await page.waitForRequest(/browse\/__data\.json.*q=cof/);
  await search.pressSequentially("fee");
  release();
  await page.waitForTimeout(1000);

  await expect(search).toHaveValue("coffee");
  await expect(page).toHaveURL("/browse?q=coffee");
});
