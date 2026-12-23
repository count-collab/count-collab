import { expect, type Locator, test } from "@playwright/test";

/** Measure elements in the same frame, so a page that is still settling can't shift them apart. */
function measure(container: Locator, selectors: string[]) {
  return container.evaluate(
    (root, list) =>
      list.map((selector) => {
        const element = root.querySelector(selector);
        const box = element?.getBoundingClientRect();
        if (!box?.width) throw new Error(`${selector} is not visible`);
        return { x: box.x, y: box.y, width: box.width, height: box.height };
      }),
    selectors,
  );
}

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
    await expect(browseLink).toHaveAttribute("href", "/browse?type=counters");
  });

  test("places use cases before features and teams", async ({
    page,
  }) => {
    await page.goto("/?landing");
    const sections = page.locator(
      "#how-it-works, #use-cases, #teams, #features",
    );
    await expect(sections).toHaveCount(4);
    expect(await sections.evaluateAll((elements) => elements.map((el) => el.id)))
      .toEqual(["how-it-works", "use-cases", "features", "teams"]);
  });

  test("expands one use case at a time on desktop and mobile", async ({
    page,
  }) => {
    await page.goto("/?landing");
    const explorer = page.locator("#use-cases");
    const cards = explorer.locator("details");
    const first = cards.nth(0);
    const games = cards.nth(3);

    await expect(cards).toHaveCount(6);
    await expect(first).toHaveAttribute("open", "");
    await expect(first.locator("p")).toBeVisible();
    await expect(games.locator("p")).not.toBeVisible();

    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await games.locator("summary").focus();
      await page.keyboard.press("Enter");
      await expect(games).toHaveAttribute("open", "");
      await expect(games.locator("p")).toBeVisible();
      await expect(first.locator("p")).not.toBeVisible();
      await expect(explorer.locator("details[open]")).toHaveCount(1);
      await first.locator("summary").click();
      await expect(first).toHaveAttribute("open", "");
    }

    await expect(
      explorer.getByRole("link", { name: /Explore community goals/ }),
    ).toHaveAttribute("href", "/use-cases/community-goals");
  });

  test("centers the expand icon at desktop and mobile widths", async ({
    page,
  }) => {
    await page.goto("/?landing");
    const card = page.locator("#use-cases details:not([open])").first();

    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 900 });
      const [circle, icon] = await measure(card, [
        ".indicator",
        ".indicator svg",
      ]);
      expect(icon.x + icon.width / 2).toBeCloseTo(circle.x + circle.width / 2);
      expect(icon.y + icon.height / 2).toBeCloseTo(circle.y + circle.height / 2);
      if (width > 767) {
        const [circleBelow, title] = await measure(card, [
          ".indicator",
          ".compact-title",
        ]);
        expect(title.x + title.width / 2).toBeCloseTo(
          circleBelow.x + circleBelow.width / 2,
        );
      }
    }
  });

  test("keeps the expanded title close to its description", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?landing");
    const cards = page.locator("#use-cases details");

    for (const width of [1440, 375]) {
      await page.setViewportSize({ width, height: 900 });
      for (let index = 0; index < 6; index++) {
        const card = cards.nth(index);
        if (!(await card.evaluate((element) => element.hasAttribute("open")))) {
          await card.locator("summary").click();
        }
        const [heading, description] = await measure(card, [
          ".expanded-title",
          "p",
        ]);
        const gap = description.y - (heading.y + heading.height);
        expect(gap).toBeGreaterThanOrEqual(8);
        expect(gap).toBeLessThanOrEqual(16);
      }
    }
  });

  test("keeps description wrapping stable while a desktop card expands", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/?landing");
    const card = page.locator("#use-cases details").nth(1);
    const description = card.locator("p");
    const widthBefore = await description.evaluate(
      (element) => getComputedStyle(element).width,
    );

    await card.locator("summary").click();
    const widthDuring = await description.evaluate((element) => {
      const transition = element
        .closest("details")
        ?.getAnimations()
        .find(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === "flex-grow",
        );
      transition?.pause();
      if (transition) transition.currentTime = 225;
      return getComputedStyle(element).width;
    });

    expect(widthDuring).toBe(widthBefore);
    await expect(description).toBeVisible();
    expect(
      await description.evaluate((element) => element.getBoundingClientRect().width),
    ).toBeCloseTo(Number.parseFloat(widthBefore));
  });

  test("animates mobile cards vertically unless reduced motion is requested", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/?landing");
    const cards = page.locator("#use-cases details");
    await cards.nth(1).locator("summary").click();

    for (const card of [cards.nth(0), cards.nth(1)]) {
      const midHeight = await card.evaluate((element) => {
        const transition = element.getAnimations().find(
          (animation): animation is CSSTransition =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === "height",
        );
        if (!transition) throw new Error("Missing height transition");
        transition.pause();
        transition.currentTime = 225;
        const height = element.getBoundingClientRect().height;
        transition.finish();
        return height;
      });
      expect(midHeight).toBeGreaterThan(72);
      expect(midHeight).toBeLessThan(304);
    }

    await page.emulateMedia({ reducedMotion: "reduce" });
    await cards.nth(2).locator("summary").click();
    expect(await cards.nth(2).evaluate((element) => element.getAnimations().length)).toBe(0);
    await expect(cards.nth(2).locator("p")).toBeVisible();
  });
});

test("use-case cards work without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/?landing");

  const cards = page.locator("#use-cases details");
  await expect(cards.first()).toHaveAttribute("open", "");
  await cards.nth(4).locator("summary").click();
  await expect(cards.nth(4).locator("p")).toBeVisible();
  await expect(cards.first().locator("p")).not.toBeVisible();
  await context.close();
});
