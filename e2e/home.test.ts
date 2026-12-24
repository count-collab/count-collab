import { expect, type Page, test } from "@playwright/test";
import { inArray } from "drizzle-orm";
import { db } from "../src/lib/db";
import {
  counterFollowers,
  counterMembers,
  counters,
  dashboards,
  teamMembers,
  teams,
} from "../src/lib/db/schema";
import {
  authenticate,
  createTestUser,
  deleteCounters,
  deleteTeams,
  deleteUsers,
  newAuthedContext,
  type TestUser,
} from "./auth-helpers";

const PHONE = { width: 320, height: 640 };
const TEAM_COUNTERS = 18;

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
}

const item = (page: Page, title: string) =>
  page.getByRole("listitem").filter({ hasText: title });

test("signed-out visitors see public activity on Home", async ({ page }) => {
  await open(page, "/home");
  await expect(
    page.getByRole("heading", { name: /Count together/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Your collection" }),
  ).toHaveCount(0);

  await page.goto("/my/teams");
  await expect(page).toHaveURL(/\/login\?redirectTo=%2Fhome%3Ftab%3Dteams$/);
});

test.describe("collection", () => {
  let user: TestUser;
  let anna: TestUser;
  let teamId = "";
  let counterIds: string[] = [];

  test.beforeEach(async ({ context }) => {
    counterIds = [];
    teamId = "";
    [user, anna] = await Promise.all([
      createTestUser("home"),
      createTestUser("home-anna"),
    ]);
    await authenticate(context, user);
  });

  test.afterEach(async () => {
    await deleteTeams(teamId ? [teamId] : []);
    await deleteCounters(counterIds);
    await db
      .delete(dashboards)
      .where(inArray(dashboards.ownerId, [user.id, anna.id]));
    await deleteUsers([user, anna]);
  });

  async function addCounters() {
    const [team] = await db
      .insert(teams)
      .values({ name: "Home test team", createdBy: anna.id })
      .returning({ id: teams.id });
    teamId = team.id;
    await db
      .insert(teamMembers)
      .values({ teamId, userId: user.id, role: "incrementer" });

    const hidden = { isPublic: 0, visibilityMode: "private" as const };
    const rows = await db
      .insert(counters)
      .values([
        {
          title: "Mine",
          ownerId: user.id,
          count: 41,
          counterMode: "both",
          ...hidden,
        },
        { title: "Invited", ownerId: anna.id, ...hidden },
        { title: "Kept public", ownerId: anna.id },
        { title: "Kept private", ownerId: anna.id, ...hidden },
        { title: "Not accessible", ownerId: anna.id, ...hidden },
        ...Array.from({ length: TEAM_COUNTERS }, (_, i) => ({
          title: `Team counter ${i + 1}`,
          ownerId: user.id,
          teamId,
          updatedAt: new Date(Date.now() - (i + 1) * 60_000),
          ...hidden,
        })),
      ])
      .returning({ id: counters.id, title: counters.title });
    counterIds = rows.map((row) => row.id);
    const id = (title: string) =>
      rows.find((row) => row.title === title)?.id ?? "";

    await db.insert(counterMembers).values({
      counterId: id("Invited"),
      userId: user.id,
      role: "viewer",
    });
    await db.insert(counterFollowers).values([
      { counterId: id("Kept public"), userId: user.id },
      { counterId: id("Kept private"), userId: user.id },
      // Saved and available through the team: must still appear once
      { counterId: id("Team counter 1"), userId: user.id },
    ]);
  }

  test("labels every item once and filters across all pages", async ({
    page,
  }) => {
    await addCounters();
    await open(page, "/home");

    await expect(item(page, "Mine")).toContainText("Owned");
    await expect(item(page, "Mine")).toContainText("Private");
    await expect(item(page, "Invited")).toContainText(`@${anna.username}`);
    await expect(item(page, "Kept public")).toContainText(`@${anna.username}`);
    await expect(item(page, "Kept private")).toContainText(`@${anna.username}`);
    await expect(item(page, "Not accessible")).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Team counter 1", exact: true }),
    ).toHaveCount(1);

    const filter = page.getByRole("navigation", { name: "Filter counters" });
    await filter.getByRole("link", { name: "Home test team" }).click();
    await expect(page).toHaveURL(new RegExp(`filter=${teamId}`));
    await expect(item(page, "Mine")).toHaveCount(0);
    const teamLinks = page.getByRole("link", { name: /^Team counter/ });
    await expect(teamLinks).toHaveCount(16);
    await page.getByRole("link", { name: /Next/ }).click();
    await expect(teamLinks).toHaveCount(TEAM_COUNTERS - 16);

    await page.goBack();
    await expect(teamLinks).toHaveCount(16);

    await filter.getByRole("link", { name: "Shared" }).click();
    await expect(item(page, "Invited")).toBeVisible();
    await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(1);
  });

  test("counts from the list on a phone", async ({ page }) => {
    await addCounters();
    await page.setViewportSize(PHONE);
    await open(page, "/home");

    expect(
      await page
        .getByRole("navigation", { name: "Your collection" })
        .evaluate((nav) => nav.scrollWidth - nav.clientWidth),
    ).toBeLessThanOrEqual(0);

    const button = page.getByRole("button", { name: "Add one to Mine" });
    const bounds = await button.boundingBox();
    expect(bounds?.width).toBeGreaterThanOrEqual(44);
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
    await button.click();
    await expect(item(page, "Mine").getByLabel("42")).toBeVisible();
    await page.getByRole("button", { name: "Subtract one from Mine" }).click();
    await expect(item(page, "Mine").getByLabel("41")).toBeVisible();
    await expect(page).toHaveURL(/\/home$/);

    await expect(
      page.getByRole("button", { name: "Add one to Kept private" }),
    ).toBeVisible();
    await expect(item(page, "Invited").getByRole("button")).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(PHONE.width);

    await page.getByRole("link", { name: "Mine", exact: true }).click();
    await expect(page).toHaveURL(/\/c\/[0-9a-f-]{36}\/mine$/);
  });

  test("shows counts by other people and new counters live", async ({
    page,
    browser,
  }) => {
    await addCounters();
    const teamCounter = counterIds[5];
    await db
      .insert(teamMembers)
      .values({ teamId, userId: anna.id, role: "owner" });
    await open(page, "/home");
    await expect(item(page, "Kept private").getByLabel("0")).toBeVisible();
    // Room subscriptions need a moment after hydration
    await page.waitForTimeout(1000);

    const annaContext = await newAuthedContext(browser, anna);
    const byTeamMember = await annaContext.request.post(
      `/api/counters/${teamCounter}`,
    );
    expect(byTeamMember.ok()).toBe(true);
    // Private, because public counting shares one cooldown with parallel tests
    const bySavedOwner = await annaContext.request.post(
      `/api/counters/${counterIds[3]}`,
    );
    expect(bySavedOwner.ok()).toBe(true);

    await expect(
      page
        .getByRole("listitem")
        .filter({ has: page.getByRole("link", { name: "Team counter 1", exact: true }) })
        .getByLabel("1", { exact: true }),
    ).toBeVisible();
    await expect(
      item(page, "Kept private").getByLabel("1", { exact: true }),
    ).toBeVisible();

    const created = await page.context().request.post("/api/counters", {
      data: { title: "Made elsewhere", visibility: "private" },
    });
    expect(created.ok()).toBe(true);
    counterIds.push((await created.json()).id);
    await expect(item(page, "Made elsewhere")).toBeVisible();

    await annaContext.close();
  });

  test("lists dashboards and leads old addresses to their tab", async ({
    page,
  }) => {
    await db.insert(dashboards).values({
      title: "Private overview",
      ownerId: user.id,
      visibilityMode: "private",
    });
    await open(page, "/my/dashboards");
    await expect(page).toHaveURL(/\/home\?tab=dashboards$/);
    await expect(item(page, "Private overview")).toContainText("Owned");
    await expect(item(page, "Private overview")).toContainText("0 counters");

    await page
      .getByRole("navigation", { name: "Filter dashboards" })
      .getByRole("link", { name: "Saved" })
      .click();
    await expect(page.getByText("Save a dashboard to find it")).toBeVisible();
  });

  test("helps new users start and explains teams", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await open(page, "/home");
    await expect(
      page.getByRole("link", { name: "Create counter", exact: true }).last(),
    ).toHaveAttribute("href", "/create?type=counter");

    await page
      .getByRole("navigation", { name: "Your collection" })
      .getByRole("link", { name: "Teams" })
      .click();
    await expect(
      page.getByRole("link", { name: "Create your first team" }),
    ).toBeVisible();
  });
});
