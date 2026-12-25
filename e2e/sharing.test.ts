import { expect, type Locator, type Page, test } from "@playwright/test";
import { db } from "../src/lib/db";
import { counterMembers, counters } from "../src/lib/db/schema";
import {
  createTestUser,
  deleteCounters,
  deleteUsers,
  newAuthedContext,
  type TestUser,
} from "./auth-helpers";

const PHONE = { width: 320, height: 640 };

async function readLink(sheet: Locator) {
  return ((await sheet.getByTestId("share-url").textContent()) ?? "").trim();
}

async function openShareSheet(page: Page) {
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Share counter" });
  await expect(sheet).toBeVisible();
  return sheet;
}

test("a guest creates a counter and can share it right away", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  // Headless Chromium has no share menu, so stub it to render both buttons
  await page.addInitScript(() => {
    navigator.share = async () => {};
  });
  await page.goto("/create?type=counter");
  await page.locator("#svelte-announcer").waitFor({ state: "attached" });
  await expect(page.getByRole("button", { name: "Continue" })).toHaveCount(0);

  await page.getByRole("button", { name: /^Public/ }).click();
  await page.getByRole("button", { name: /^Increment only/ }).click();
  await page.getByPlaceholder("Give it a name...").fill("Guest sharing test");
  await page.getByRole("button", { name: /^Create/ }).click();
  await page.waitForURL(/\/c\/[0-9a-f-]{36}/);
  const id = /\/c\/([0-9a-f-]{36})/.exec(page.url())?.[1] ?? "";

  try {
    const sheet = await openShareSheet(page);
    await expect(sheet).toContainText("Anyone can view and count.");
    await expect(sheet.getByTestId("share-url")).toContainText(`/c/${id}`);
    await expect(
      sheet.getByRole("button", { name: "People with access" }),
    ).toHaveCount(0);
    for (const name of ["Share link", "Copy link"]) {
      await expect(sheet.getByRole("button", { name })).toHaveCSS(
        "height",
        "44px",
      );
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(PHONE.width);
  } finally {
    await deleteCounters([id]);
  }
});

test("long titles and descriptions leave room for counting on a phone", async ({
  page,
}) => {
  const longText = "Please count every meeting only once. ".repeat(20);
  const [counter] = await db
    .insert(counters)
    .values({ title: "A long counter title ".repeat(8).trim(),
      description: longText,
    })
    .returning({ id: counters.id });

  try {
    await page.setViewportSize(PHONE);
    await page.goto(`/c/${counter.id}`);
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });

    await expect(
      page.getByRole("button", { name: "Increment counter" }),
    ).toBeInViewport({ ratio: 1 });
    const description = page.getByTestId("resource-description");
    const hiddenHeight = () =>
      description.evaluate((el) => el.scrollHeight - el.clientHeight);
    await expect(page.getByText("Public", { exact: true })).toBeHidden();
    await expect(page.getByText(/^Created/)).toBeHidden();
    await expect(description).toHaveCSS("mask-image", /linear-gradient/);
    expect(await hiddenHeight()).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Show more" }).click();
    await expect(page.getByText("Public", { exact: true })).toBeVisible();
    await expect(page.getByText(/^Created/)).toBeVisible();
    await expect(description).toHaveCSS("mask-image", "none");
    expect(await hiddenHeight()).toBeLessThanOrEqual(1);

    await page.getByRole("button", { name: "Show less" }).click();
    await expect(page.getByText(/^Created/)).toBeHidden();
  } finally {
    await deleteCounters([counter.id]);
  }
});

test("a very large count fits on a phone", async ({ page }) => {
  const [counter] = await db
    .insert(counters)
    .values({ title: "Large count test", count: -2147483647 })
    .returning({ id: counters.id });

  try {
    await page.setViewportSize(PHONE);
    await page.goto(`/c/${counter.id}`);
    const bounds = await page.getByLabel("-2,147,483,647").boundingBox();
    expect(bounds?.x).toBeGreaterThanOrEqual(0);
    expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(
      PHONE.width,
    );
  } finally {
    await deleteCounters([counter.id]);
  }
});

test.describe("private counter", () => {
  let users: TestUser[] = [];
  let counterId = "";

  test.beforeEach(async () => {
    counterId = "";
    const [owner, incrementer, viewer] = await Promise.all([
      createTestUser("share-owner"),
      createTestUser("share-inc"),
      createTestUser("share-view"),
    ]);
    users = [owner, incrementer, viewer];
    const [counter] = await db
      .insert(counters)
      .values({
        title: "Private sharing test",
        ownerId: owner.id,
        isPublic: 0,
        visibilityMode: "private",
        shareToken: `e2e-share-${owner.id}`,
      })
      .returning({ id: counters.id });
    counterId = counter.id;
    await db.insert(counterMembers).values([
      { counterId, userId: incrementer.id, role: "incrementer" },
      { counterId, userId: viewer.id, role: "viewer" },
    ]);
  });

  test.afterEach(async () => {
    await deleteCounters(counterId ? [counterId] : []);
    await deleteUsers(users);
  });

  test("members who can count share a working link, viewers a limited one", async ({
    browser,
    page: guest,
  }) => {
    const links: string[] = [];
    for (const user of users.slice(1)) {
      const context = await newAuthedContext(browser, user);
      const page = await context.newPage();
      await page.goto(`/c/${counterId}`);
      const sheet = await openShareSheet(page);
      links.push(await readLink(sheet));
      await context.close();
    }
    const [incrementerLink, viewerLink] = links;

    expect((await guest.goto(viewerLink))?.status()).toBe(404);
    expect((await guest.goto(incrementerLink))?.status()).toBe(200);

    // Link visitors pass on the same access
    const sheet = await openShareSheet(guest);
    await expect(sheet.getByTestId("share-url")).toHaveText(incrementerLink);
  });

  test("an admin resets the link and shares the new one", async ({
    browser,
    page: guest,
  }) => {
    const context = await newAuthedContext(browser, users[0]);
    const page = await context.newPage();
    await page.goto(`/c/${counterId}`);
    let sheet = await openShareSheet(page);
    const oldLink = await readLink(sheet);

    await sheet.getByRole("button", { name: "People with access" }).click();
    await page.getByRole("button", { name: "Reset link" }).click();
    await page
      .getByRole("dialog", { name: "Reset private link?" })
      .getByRole("button", { name: "Reset link" })
      .click();
    await expect(page.getByText(/Link reset/)).toBeVisible();
    await page.getByRole("button", { name: "Done" }).click();

    sheet = await openShareSheet(page);
    await expect(sheet.getByTestId("share-url")).not.toHaveText(oldLink);
    const newLink = await readLink(sheet);
    await context.close();

    expect((await guest.goto(oldLink))?.status()).toBe(404);
    expect((await guest.goto(newLink))?.status()).toBe(200);
  });

  test("a member leaves from the actions menu", async ({ browser }) => {
    const context = await newAuthedContext(browser, users[2]);
    const page = await context.newPage();
    await page.setViewportSize(PHONE);
    await page.goto(`/c/${counterId}`);
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });
    await page.getByRole("button", { name: "Counter actions" }).click();
    await page.getByRole("button", { name: "Leave", exact: true }).click();
    await page
      .getByRole("dialog", { name: "Leave counter?" })
      .getByRole("button", { name: "Leave" })
      .click();

    await expect(page).toHaveURL(/\/home$/);
    expect((await page.goto(`/c/${counterId}`))?.status()).toBe(404);
    await context.close();
  });
});
