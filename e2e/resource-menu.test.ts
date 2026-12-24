import { expect, test } from "@playwright/test";
import { db } from "../src/lib/db";
import { counters } from "../src/lib/db/schema";
import {
  authenticate,
  createTestUser,
  deleteCounters,
  deleteUsers,
} from "./auth-helpers";

test("keeps Remove from saved on one line on a phone", async ({
  context,
  page,
}) => {
  const user = await createTestUser("saved-menu");
  await authenticate(context, user);
  const [counter] = await db
    .insert(counters)
    .values({ title: "Saved menu counter" })
    .returning({ id: counters.id });

  try {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/c/${counter.id}`);
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });
    const trigger = page.getByRole("button", { name: "Counter actions" });
    await trigger.click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("main").getByText("Saved by")).toBeAttached();
    await trigger.click();

    const item = page.getByRole("button", { name: "Remove from saved" });
    await expect(item).toBeInViewport({ ratio: 1 });
    expect((await item.boundingBox())?.height).toBeLessThanOrEqual(36);
  } finally {
    await deleteCounters([counter.id]);
    await deleteUsers([user]);
  }
});
