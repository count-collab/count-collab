import { expect, test } from "@playwright/test";
import { faqItems } from "../src/lib/data/faq";

test.describe("Marketing discoverability without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("identifies the official product domain in homepage structured data", async ({
    page,
  }) => {
    await page.goto("/");

    const structuredData = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(structuredData).not.toBeNull();
    const graph = JSON.parse(structuredData ?? "")["@graph"];
    const application = graph.find(
      (entry: { "@type": string }) => entry["@type"] === "WebApplication",
    );
    expect(application?.url).toBe("https://count-collab.cc");
    expect(structuredData).not.toContain("https://countcollab.com");
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(description).toContain("Public counting needs no account");
    expect(description).toContain("Sign in for private counter management");
    expect(application?.description).toBe(description);
  });

  for (const path of ["/", "/faq"]) {
    test(`renders every FAQ answer in the initial DOM on ${path}`, async ({
      page,
    }) => {
      await page.goto(path);

      const container = page.locator(path === "/" ? "#faq" : "main");
      const accordion = container.locator("details");
      await expect(accordion).toHaveCount(faqItems.length);
      await expect(container.locator("details[open]")).toHaveCount(0);
      for (const item of faqItems) {
        await expect(
          accordion.getByText(item.answer, { exact: true }),
        ).toBeAttached();
        await expect(
          accordion.getByText(item.answer, { exact: true }),
        ).not.toBeVisible();
      }
    });
  }

  test("supports mouse and keyboard disclosure with one answer open at a time", async ({
    page,
  }) => {
    await page.goto("/faq");

    const firstSummary = page.locator("summary").filter({
      hasText: faqItems[0].question,
    });
    const secondSummary = page.locator("summary").filter({
      hasText: faqItems[1].question,
    });
    const firstAnswer = page.getByText(faqItems[0].answer, { exact: true });
    const secondAnswer = page.getByText(faqItems[1].answer, { exact: true });

    await firstSummary.click();
    await expect(firstAnswer).toBeVisible();

    await secondSummary.focus();
    await page.keyboard.press("Enter");
    await expect(secondAnswer).toBeVisible();
    await expect(firstAnswer).not.toBeVisible();
    await expect(page.locator("main details[open]")).toHaveCount(1);

    await page.keyboard.press("Space");
    await expect(secondAnswer).not.toBeVisible();
    await expect(page.locator("main details[open]")).toHaveCount(0);
  });

  test("explains link access, revocation, history, and limits without JavaScript", async ({
    page,
  }) => {
    await page.goto("/faq");

    const topics = [
      {
        question: "Who can use a private counter link?",
        explanations: [
          "without signing in",
          "does not grant permission to edit settings or manage members",
          "Forwarding it gives the recipient the same",
        ],
      },
      {
        question: "What happens if I reset a private counter link?",
        explanations: [
          "invalidates the old link",
          "removes the counter from the lists of people who saved it",
          "membership remains unchanged",
        ],
      },
      {
        question: "How much activity history can I see?",
        explanations: [
          "up to 20",
          '"Someone"',
          "not deleted just because",
          "does not offer full-history browsing",
        ],
      },
      {
        question: "Can anonymous counters expire?",
        explanations: [
          "no owner and no team",
          "eligible for cleanup after 30 days",
          "Viewing a counter does not reset",
          "excluded from this inactivity cleanup rule",
        ],
      },
      {
        question: "Is there a cooldown between counter updates?",
        explanations: [
          "By default",
          "Administrators can change these defaults",
          "Private counters skip the public platform cooldown",
          "counter-wide debounce",
        ],
      },
    ];

    for (const topic of topics) {
      const summary = page.locator("summary").filter({
        hasText: topic.question,
      });
      await summary.click();
      const answer = summary.locator("..").locator("div");
      await expect(answer).toBeVisible();
      for (const explanation of topic.explanations) {
        await expect(answer).toContainText(explanation);
      }
    }
  });

  test("makes the community-goals guide discoverable and actionable", async ({
    page,
  }) => {
    for (const path of ["/", "/features", "/use-cases"]) {
      await page.goto(path);
      await expect(
        page.locator('main a[href="/use-cases/community-goals"]').first(),
      ).toBeVisible();
    }

    await page.goto("/use-cases/community-goals?source=test");
    await expect(page).toHaveTitle(
      "Community Goal Counter: Track Shared Progress | Count Collab",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/use-cases\/community-goals$/,
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /milestones/,
    );
    const main = page.locator("main");
    await expect(main).toContainText("enable counter goals");
    await expect(main).toContainText("public progress, selected contributors");
    await expect(main).toContainText("can be forwarded");
    await expect(main).toContainText("not an automatic combined total");
    await expect(
      main.getByRole("link", { name: "Create a goal counter" }).first(),
    ).toHaveAttribute("href", "/login?redirectTo=%2Fcreate%3Ftype%3Dcounter");
    const callToAction = main.getByRole("heading", {
      name: "Give your next milestone a shared count.",
    });
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(callToAction).toBeVisible();
    }
  });

  test("uses consistent use-case link colors in light and dark themes", async ({
    page,
  }) => {
    await page.goto("/use-cases");
    const tallyLink = page.locator('main a[href="/tally-counter"]');
    const goalLink = page.locator('main a[href="/use-cases/community-goals"]');

    for (const dark of [false, true]) {
      await page.evaluate((enabled) => {
        document.documentElement.classList.toggle("dark", enabled);
      }, dark);
      const color = await tallyLink.evaluate(
        (element) => getComputedStyle(element).color,
      );
      await expect(goalLink).toHaveCSS("color", color);
      const decoration = await tallyLink.evaluate(
        (element) => getComputedStyle(element).textDecorationColor,
      );
      await expect(goalLink).toHaveCSS("text-decoration-color", decoration);
    }
  });

  test("renders the counting steps and feature details without JavaScript", async ({
    page,
  }) => {
    await page.goto("/?landing");

    const process = page.locator("#how-it-works");
    await expect(process.getByRole("heading", { level: 2 })).toHaveText(
      "From a counter to a shared total.",
    );
    await expect(process.getByRole("heading", { level: 3 })).toHaveText([
      "01Create",
      "02Share",
      "03Count together",
    ]);
    await expect(process).toContainText("Public counters need no account");
    await expect(process).toContainText("Allowed changes update live");
    await expect(process).toContainText("cooldowns still apply");
    const sharedCount = process.locator(".steps li").nth(2);
    await expect(sharedCount.locator(".count-digit")).toHaveText([
      "0",
      "1",
      "2",
      "3",
    ]);
    await expect(sharedCount.locator(".illustration-line circle")).toHaveCount(
      3,
    );
    await expect(
      sharedCount.locator(".increment-token animateMotion"),
    ).toHaveCount(3);
    await expect(
      sharedCount.locator(".increment-token .increment-disc"),
    ).toHaveCount(3);
    await expect(
      process.getByRole("link", { name: /How access works/ }),
    ).toHaveAttribute("href", "#faq");

    const features = page.locator("#features");
    await expect(features.locator("dt")).toHaveCount(8);
    await expect(features).toContainText("recent changes and timestamps");
    await expect(features).toContainText(
      "Private share links grant viewing and counting access",
    );
    await expect(features).toContainText(
      "Sign in to create read-only or private counters",
    );
    await expect(features).toContainText(
      "Create and use public counters without signing up",
    );
  });

  test("qualifies history and private access on the features page", async ({
    page,
  }) => {
    await page.goto("/features");

    const history = page
      .getByRole("heading", { name: "Activity History", exact: true })
      .locator("..");
    await expect(history).toContainText("recent count changes");
    await expect(history).toContainText("Someone");
    await expect(history).not.toContainText("complete activity log");

    const visibility = page
      .getByRole("heading", { name: /^Public & Private/ })
      .locator("..");
    await expect(visibility).toContainText(/private-link holders|share-token/);
    await expect(visibility).not.toContainText("private for your team only");

    const accounts = page
      .getByRole("heading", { name: "Public Counting, No Account" })
      .locator("..");
    await expect(accounts).toContainText("Signing in is required");
    await expect(accounts).toContainText(
      "public read-only or private counters",
    );
  });
});

test("respects reduced motion in the counting process", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?landing");

  const process = page.locator("#how-it-works");
  const animationCount = () =>
    process.evaluate(
      (element) => element.getAnimations({ subtree: true }).length,
    );

  await expect.poll(animationCount).toBeGreaterThan(0);
  expect(
    await page
      .locator("#features")
      .evaluate((element) => element.getAnimations({ subtree: true }).length),
  ).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(animationCount).toBe(0);
});

test("keeps FAQ disclosure functional after hydration", async ({ page }) => {
  await page.goto("/faq");
  await page
    .locator("summary")
    .filter({ hasText: faqItems[0].question })
    .click();
  await expect(
    page.getByText(faqItems[0].answer, { exact: true }),
  ).toBeVisible();
  await page
    .locator("summary")
    .filter({ hasText: faqItems[1].question })
    .click();
  await expect(
    page.getByText(faqItems[0].answer, { exact: true }),
  ).not.toBeVisible();
  await expect(
    page.getByText(faqItems[1].answer, { exact: true }),
  ).toBeVisible();
});
