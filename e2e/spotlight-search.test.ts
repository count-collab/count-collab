import { type BrowserContext, expect, test } from "@playwright/test";
import { inArray } from "drizzle-orm";
import { db } from "../src/lib/db";
import {
  counterMembers,
  counters,
  dashboardItems,
  dashboardMembers,
  dashboards,
  teamMembers,
  teams,
} from "../src/lib/db/schema";
import { SEARCH_LIMIT } from "../src/lib/search";
import {
  createTestUser,
  deleteCounters,
  deleteTeams,
  deleteUsers,
  newAuthedContext,
  type TestUser,
} from "./auth-helpers";

let viewer: TestUser;
let owner: TestUser;
let context: BrowserContext | undefined;
let counterIds: string[];
let dashboardIds: string[];
let teamIds: string[];
let prefix: string;

test.beforeEach(async () => {
  counterIds = [];
  dashboardIds = [];
  teamIds = [];
  context = undefined;
  prefix = `Spotlight-${crypto.randomUUID()}`;
  viewer = await createTestUser("search-viewer");
  owner = await createTestUser("search-owner");
});

test.afterEach(async () => {
  await context?.close();
  if (dashboardIds.length) {
    await db.delete(dashboards).where(inArray(dashboards.id, dashboardIds));
  }
  await deleteCounters(counterIds);
  await deleteTeams(teamIds);
  await deleteUsers([viewer, owner]);
});

async function seed() {
  const [team] = await db
    .insert(teams)
    .values({
      name: prefix,
      createdBy: owner.id,
    })
    .returning();
  teamIds.push(team.id);
  await db.insert(teamMembers).values({
    teamId: team.id,
    userId: viewer.id,
    role: "viewer",
  });

  const counterRows = await db
    .insert(counters)
    .values([
      {
        title: `${prefix} owned`,
        ownerId: viewer.id,
        visibilityMode: "private",
        isPublic: 0,
        count: 42,
      },
      {
        title: `${prefix} invited`,
        ownerId: owner.id,
        visibilityMode: "private",
        isPublic: 0,
        count: 7,
      },
      {
        title: `${prefix} team`,
        ownerId: owner.id,
        teamId: team.id,
        visibilityMode: "private",
        isPublic: 0,
        count: 8,
      },
      {
        title: `${prefix} public-owned`,
        ownerId: viewer.id,
        visibilityMode: "public",
        count: 9,
      },
      {
        title: `${prefix} public`,
        ownerId: owner.id,
        visibilityMode: "public",
        count: 999,
      },
      {
        title: `${prefix} read-only`,
        ownerId: owner.id,
        visibilityMode: "public_readonly",
        count: 1000,
      },
      {
        title: `${prefix} hidden`,
        ownerId: owner.id,
        visibilityMode: "private",
        isPublic: 0,
        count: 12345,
      },
    ])
    .returning();
  counterIds.push(...counterRows.map((row) => row.id));
  await db.insert(counterMembers).values({
    counterId: counterRows[1].id,
    userId: viewer.id,
    role: "viewer",
  });

  const dashboardRows = await db
    .insert(dashboards)
    .values([
      {
        title: `${prefix} own-board`,
        ownerId: viewer.id,
        visibilityMode: "private",
      },
      {
        title: `${prefix} invited-board`,
        ownerId: owner.id,
        visibilityMode: "private",
      },
      {
        title: `${prefix} team-board`,
        ownerId: owner.id,
        teamId: team.id,
        visibilityMode: "private",
      },
      {
        title: `${prefix} public-board`,
        ownerId: owner.id,
        visibilityMode: "public",
      },
      {
        title: `${prefix} hidden-board`,
        ownerId: owner.id,
        visibilityMode: "private",
      },
    ])
    .returning();
  dashboardIds.push(...dashboardRows.map((row) => row.id));
  await db.insert(dashboardMembers).values({
    dashboardId: dashboardRows[1].id,
    userId: viewer.id,
    role: "viewer",
  });
  await db.insert(dashboardItems).values([
    {
      dashboardId: dashboardRows[0].id,
      counterId: counterRows[0].id,
      positionX: 0,
    },
    {
      dashboardId: dashboardRows[0].id,
      counterId: counterRows[1].id,
      positionX: 1,
    },
    {
      dashboardId: dashboardRows[3].id,
      counterId: counterRows[4].id,
      positionX: 0,
    },
    {
      dashboardId: dashboardRows[3].id,
      counterId: counterRows[6].id,
      positionX: 1,
    },
  ]);
  return { counterRows, dashboardRows };
}

test("anonymous search returns only public resources and opens a counter", async ({
  browser,
}) => {
  const { counterRows, dashboardRows } = await seed();
  context = await browser.newContext();
  const response = await context.request.get(
    `/api/search?type=all&q=${prefix}&userId=${viewer.id}`,
  );
  expect(response.ok()).toBe(true);
  const body = await response.json();
  expect(body.counters.map((item: { id: string }) => item.id).sort()).toEqual(
    counterRows
      .slice(3, 6)
      .map((row) => row.id)
      .sort(),
  );
  expect(body.dashboards.map((item: { id: string }) => item.id)).toEqual([
    dashboardRows[3].id,
  ]);
  expect(
    [...body.counters, ...body.dashboards].every(
      (item: { isAccessible: boolean }) => !item.isAccessible,
    ),
  ).toBe(true);

  const page = await context.newPage();
  await page.goto("/counters");
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
  await page
    .getByRole("button", { name: "Search counters and dashboards" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Search", exact: true });
  await dialog.getByRole("combobox").fill(prefix);
  await expect(dialog.getByRole("option")).toHaveCount(4);
  await expect(
    dialog.getByRole("group", { name: "Your counters" }),
  ).toHaveCount(0);
  await expect(
    dialog.getByRole("group", { name: "Your dashboards" }),
  ).toHaveCount(0);
  await expect(
    dialog.getByRole("group", { name: "Public counters" }).getByRole("option"),
  ).toHaveCount(3);
  await expect(
    dialog
      .getByRole("group", { name: "Public dashboards" })
      .getByRole("option"),
  ).toHaveCount(1);
  await dialog
    .getByRole("option", { name: new RegExp(`${prefix} public Current value`) })
    .click();
  await expect(page).toHaveURL(new RegExp(`/c/${counterRows[4].id}`));
  await expect(dialog).toBeHidden();
});

test("searches owned, invited, team, and public counters with values and opens a result", async ({
  browser,
}) => {
  const { counterRows } = await seed();
  context = await newAuthedContext(browser, viewer);
  const page = await context.newPage();
  await page.goto("/my");
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
  await page
    .getByRole("button", { name: "Search counters and dashboards" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Search", exact: true });
  await dialog.getByRole("combobox").fill(prefix);
  await expect(dialog.getByRole("option")).toHaveCount(10);
  const own = dialog.getByRole("group", { name: "Your counters" });
  const publicGroup = dialog.getByRole("group", { name: "Public counters" });
  await expect(own.getByRole("option")).toHaveCount(4);
  await expect(publicGroup.getByRole("option")).toHaveCount(2);
  await expect(
    own.getByRole("option", { name: new RegExp(`${prefix} owned`) }),
  ).toContainText("42");
  await expect(
    dialog.getByText(`${prefix} hidden`, { exact: true }),
  ).toHaveCount(0);
  const options = await dialog.getByRole("option").allTextContents();
  expect(
    options
      .slice(0, 7)
      .every(
        (text) =>
          !text.includes("999") &&
          !text.includes("1,000") &&
          !text.includes("public-board"),
      ),
  ).toBe(true);
  await own
    .getByRole("option", { name: new RegExp(`${prefix} owned`) })
    .click();
  await expect(page).toHaveURL(new RegExp(`/c/${counterRows[0].id}`));
  await expect(dialog).toBeHidden();
});

test("keeps existing results visible while refreshing a query", async ({
  browser,
}) => {
  await seed();
  context = await newAuthedContext(browser, viewer);
  const page = await context.newPage();
  let release = () => {};
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const nextQuery = `${prefix} owned`;
  await page.route("**/api/search?**", async (route) => {
    if (new URL(route.request().url()).searchParams.get("q") === nextQuery) {
      await pending;
    }
    await route.continue();
  });

  try {
    await page.goto("/my");
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });
    await page
      .getByRole("button", { name: "Search counters and dashboards" })
      .click();
    const dialog = page.getByRole("dialog", { name: "Search", exact: true });
    const input = dialog.getByRole("combobox");
    await input.fill(prefix);
    await expect(dialog.getByRole("option")).toHaveCount(10);
    await input.fill(nextQuery);
    await page.waitForRequest(
      (request) =>
        request.url().includes("/api/search?") &&
        new URL(request.url()).searchParams.get("q") === nextQuery,
    );
    await expect(dialog.getByRole("option")).toHaveCount(10);
    await expect(dialog.getByRole("status")).toHaveText("Searching...");
    await expect(dialog.getByRole("listbox")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    release();
    await expect(dialog.getByRole("option")).toHaveCount(1);
    await expect(dialog.getByRole("option").first()).toContainText(
      `${prefix} owned`,
    );
    await expect(dialog.getByRole("status")).toHaveCount(0);
  } finally {
    release();
  }
});

test("opens with the shortcut, searches dashboards with counts, and navigates", async ({
  browser,
}) => {
  const { dashboardRows } = await seed();
  context = await newAuthedContext(browser, viewer);
  const page = await context.newPage();
  await page.goto("/my");
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
  const isMac = await page.evaluate(() =>
    /Mac|iPhone|iPad/.test(navigator.platform),
  );
  await page.keyboard.press(isMac ? "Meta+k" : "Control+k");
  const dialog = page.getByRole("dialog", { name: "Search", exact: true });
  await expect(
    dialog.getByText("Arrow keys to choose / Enter to open / Esc to close"),
  ).toBeVisible();
  await dialog.getByRole("combobox").fill(prefix);
  await expect(dialog.getByRole("option")).toHaveCount(10);
  await expect(
    dialog.getByRole("group", { name: "Your dashboards" }).getByRole("option"),
  ).toHaveCount(3);
  const own = dialog.getByRole("option", {
    name: new RegExp(`${prefix} own-board`),
  });
  await expect(own).toContainText("2 counters");
  const publicBoard = dialog.getByRole("option", {
    name: new RegExp(`${prefix} public-board`),
  });
  await expect(publicBoard).toContainText("2 counters");
  await expect(
    dialog.getByText(`${prefix} hidden`, { exact: true }),
  ).toHaveCount(0);
  await own.click();
  await expect(page).toHaveURL(new RegExp(`/d/${dashboardRows[0].id}`));
  await expect(dialog).toBeHidden();
});

test("API bounds results, does not duplicate accessible public items, and filters private resources", async ({
  browser,
}) => {
  const { counterRows } = await seed();
  const extra = await db
    .insert(counters)
    .values(
      Array.from({ length: SEARCH_LIMIT + 1 }, (_, index) => ({
        title: `${prefix} extra-${index}`,
        visibilityMode: "public" as const,
      })),
    )
    .returning({ id: counters.id });
  counterIds.push(...extra.map((row) => row.id));
  context = await newAuthedContext(browser, viewer);
  const response = await context.request.get(
    `/api/search?type=counters&q=${prefix}`,
  );
  expect(response.ok()).toBe(true);
  const body = await response.json();
  expect(body.items).toHaveLength(SEARCH_LIMIT);
  expect(
    body.items
      .slice(0, 4)
      .every((item: { isAccessible: boolean }) => item.isAccessible),
  ).toBe(true);
  expect(
    body.items.filter((item: { id: string }) => item.id === counterRows[3].id),
  ).toHaveLength(1);
  expect(
    body.items.some((item: { id: string }) => item.id === counterRows[6].id),
  ).toBe(false);
});

test("search is accessible from the floating mobile button", async ({
  browser,
}) => {
  await seed();
  context = await newAuthedContext(browser, viewer);
  const page = await context.newPage();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/my");
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
  await page
    .getByRole("button", { name: "Search counters and dashboards" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Search", exact: true });
  await expect(
    dialog.getByText("Arrow keys to choose / Enter to open / Esc to close"),
  ).toBeHidden();
  await dialog.getByRole("combobox").fill(prefix);
  await expect(dialog.getByRole("option")).toHaveCount(10);
  await expect(dialog.getByRole("option").first()).toBeInViewport();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Search counters and dashboards" }),
  ).toBeFocused();
});

for (const viewport of [
  { width: 375, height: 812 },
  { width: 1280, height: 800 },
]) {
  test(`search launcher stays bottom-right at ${viewport.width}px`, async ({
    browser,
  }) => {
    context = await newAuthedContext(browser, viewer);
    const page = await context.newPage();
    await page.setViewportSize(viewport);
    await page.goto("/my");
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });
    const trigger = page.locator(
      'button[aria-label="Search counters and dashboards"]',
    );
    await expect(
      page
        .getByRole("navigation", { name: "Main navigation" })
        .getByRole("button", { name: "Search counters and dashboards" }),
    ).toHaveCount(0);
    const label = trigger.getByText("Search", { exact: true });
    await expect(label.locator("..")).toHaveCSS("opacity", "0");
    await expect(trigger).toHaveCSS("width", "48px");

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const position = await trigger.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return {
        position: getComputedStyle(element).position,
        right: window.innerWidth - rect.right,
        bottom: window.innerHeight - rect.bottom,
      };
    });
    expect(position.position).toBe("fixed");
    expect(position.right).toBeGreaterThanOrEqual(16);
    expect(position.bottom).toBeGreaterThanOrEqual(16);
    expect(position.right).toBeLessThan(32);
    expect(position.bottom).toBeLessThan(32);

    if (viewport.width > 500) {
      await trigger.hover();
      await expect(label.locator("..")).toHaveCSS("opacity", "1");
      await expect(trigger).toHaveCSS("width", "160px");
      await expect(trigger.locator("kbd")).toContainText(/(?:Cmd|Ctrl) K/);
      await page.mouse.move(0, 0);
      await expect(trigger).toHaveCSS("width", "48px");
      await trigger.focus();
      await expect(trigger).toHaveCSS("width", "160px");
    }

    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-hidden", "true");
    await expect(trigger).toHaveCSS("opacity", "0");
    await page
      .getByRole("dialog", { name: "Search", exact: true })
      .getByRole("button", { name: "Close" })
      .click();
    await expect(trigger).toBeFocused();
  });
}
