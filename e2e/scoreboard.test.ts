import { expect, test } from "@playwright/test";
import { db } from "../src/lib/db";
import { counterHistory, counters } from "../src/lib/db/schema";
import {
  createTestUser,
  deleteCounters,
  deleteUsers,
  newAuthedContext,
  type TestUser,
} from "./auth-helpers";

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
