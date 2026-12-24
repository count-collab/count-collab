import { expect, test } from "@playwright/test";
import {
  authenticate,
  createTestUser,
  deleteCounters,
  deleteUsers,
} from "./auth-helpers";

test("a signed-in organizer can follow the guide and set a shared goal", async ({
  browser,
}) => {
  const owner = await createTestUser("goal");
  const ownerContext = await browser.newContext();
  const visitorContext = await browser.newContext();
  let counterId: string | undefined;

  try {
    await authenticate(ownerContext, owner);
    const page = await ownerContext.newPage();
    await page.goto("/use-cases/community-goals");
    const createLink = page
      .getByRole("link", {
        name: "Create a goal counter",
      })
      .first();
    await expect(createLink).toHaveAttribute("href", "/create?type=counter");
    await createLink.click();
    await page.locator("#svelte-announcer").waitFor({ state: "attached" });
    await page.getByRole("button", { name: /^Public / }).click();
    await page.getByRole("button", { name: /^Both / }).click();
    await page.getByPlaceholder("Give it a name...").fill("Cleanup bags");
    const creation = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/counters") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Create counter" }).click();
    const created = await creation;
    expect(created.status()).toBe(201);
    counterId = (await created.json()).id;
    await expect(
      page.getByRole("button", { name: "Counter actions" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Counter actions" }).click();
    await page.getByRole("button", { name: "Edit", exact: true }).click();

    const settings = page.getByRole("dialog", { name: "Counter Settings" });
    await settings
      .getByRole("switch", { name: "Enable counter goals" })
      .click();
    await settings.getByRole("button", { name: "Add goal" }).click();
    await settings.locator('input[type="number"]').last().fill("1");
    await settings.getByPlaceholder("Goal description").fill("First bag");
    await settings.getByRole("button", { name: "Save changes" }).click();
    await expect(settings).toBeHidden();
    await expect(page.getByText("First bag")).toBeVisible();

    const visitor = await visitorContext.newPage();
    await visitor.goto(page.url());
    await expect(visitor.getByText("First bag")).toBeVisible();
    const increment = visitor.waitForResponse(
      (response) =>
        response.url().includes(`/api/counters/${counterId}`) &&
        response.request().method() === "POST",
    );
    await visitor.getByRole("button", { name: "Increment counter" }).click();
    expect((await increment).status()).toBe(200);
    await visitor.reload();
    await expect(
      visitor.getByRole("heading", { name: "Goals 1/1" }),
    ).toBeVisible();
  } finally {
    await ownerContext.close();
    await visitorContext.close();
    if (counterId) await deleteCounters([counterId]);
    await deleteUsers([owner]);
  }
});
