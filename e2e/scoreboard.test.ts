import { expect, test } from "@playwright/test";
import { db } from "../src/lib/db";
import { counterGoals, counterHistory, counters } from "../src/lib/db/schema";
import {
  createTestUser,
  deleteCounters,
  deleteUsers,
  newAuthedContext,
  type TestUser,
} from "./auth-helpers";

test("the goals list grows when the expanded scoreboard stretches it", async ({
  page,
}) => {
  const users: TestUser[] = await Promise.all(
    Array.from({ length: 12 }, (_, i) => createTestUser(`goals-${i}`)),
  );
  const [counter] = await db
    .insert(counters)
    .values({
      title: "Goals layout test",
      goalsEnabled: true,
      scoreboardEnabled: true,
    })
    .returning({ id: counters.id });

  try {
    await db.insert(counterGoals).values(
      Array.from({ length: 12 }, (_, i) => ({
        counterId: counter.id,
        amount: (i + 1) * 10,
        description: `Goal ${i + 1}`,
      })),
    );
    await db.insert(counterHistory).values(
      users.map((user) => ({
        counterId: counter.id,
        changedBy: user.id,
        previousValue: 0,
        newValue: 1,
      })),
    );

    await page.goto(`/c/${counter.id}`);
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });

    const list = page.getByTestId("goals-scroll");
    // Space between the list and the bottom of its card
    const gap = () =>
      list.evaluate((el) => {
        const card = el.closest("[data-testid=goals-card]") as HTMLElement;
        return (
          card.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom
        );
      });
    const collapsedHeight = (await list.boundingBox())?.height ?? 0;
    await expect(page.getByTestId("goals-fade-bottom")).toBeVisible();

    await page
      .getByRole("button", { name: "Show more contributors" })
      .click();

    await expect
      .poll(async () => (await list.boundingBox())?.height)
      .toBeGreaterThan(collapsedHeight);
    expect(await gap()).toBeLessThan(20);
    // The fade stays only while there is more to scroll to
    await list.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(page.getByTestId("goals-fade-bottom")).toHaveCount(0);
  } finally {
    await deleteCounters([counter.id]);
    await deleteUsers(users);
  }
});

test("you stay on the scoreboard when you rank below the top 20", async ({
  browser,
}) => {
  const users: TestUser[] = await Promise.all(
    Array.from({ length: 22 }, (_, i) => createTestUser(`score-${i}`)),
  );
  const [counter] = await db
    .insert(counters)
    .values({ title: "Scoreboard test", scoreboardEnabled: true })
    .returning({ id: counters.id });
  const last = users[21];

  try {
    // Everyone counts twice except the last user
    await db.insert(counterHistory).values(
      users
        .flatMap((user) => (user === last ? [user] : [user, user]))
        .map((user) => ({
          counterId: counter.id,
          changedBy: user.id,
          previousValue: 0,
          newValue: 1,
        })),
    );

    const context = await newAuthedContext(browser, last);
    const page = await context.newPage();
    await page.goto(`/c/${counter.id}`);
    const rows = page
      .getByRole("list", { name: "Top contributors" })
      .getByRole("listitem");

    await expect(rows).toHaveCount(6);
    await expect(rows.last()).toContainText("#22");
    await expect(rows.last()).toContainText(last.username);
    await expect(rows.last()).toHaveAttribute("aria-current", "true");

    await page.locator("#svelte-announcer").waitFor({ state: "attached" });
    await page
      .getByRole("button", { name: "Show more contributors" })
      .click();
    // The top 20 plus your own row, pinned inside the scrolling list
    await expect(rows).toHaveCount(21);
    await rows.first().scrollIntoViewIfNeeded();
    await expect(rows.last()).toBeInViewport();
    await context.close();
  } finally {
    await deleteCounters([counter.id]);
    await deleteUsers(users);
  }
});
