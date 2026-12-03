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

      const accordion = page.locator("main details");
      await expect(accordion).toHaveCount(faqItems.length);
      await expect(page.locator("main details[open]")).toHaveCount(0);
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
        question: "What happens if I regenerate a private counter link?",
        explanations: [
          "invalidates the old link",
          "removes that counter's followers",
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

  for (const path of ["/", "/features"]) {
    test(`qualifies history and private access on ${path}`, async ({
      page,
    }) => {
      await page.goto(path);

      const history = page
        .getByRole("heading", { name: "Activity History", exact: true })
        .locator("..");
      await expect(history).toContainText("recent count changes");
      await expect(history).toContainText("Someone");
      await expect(history).not.toContainText("complete activity log");

      const visibility = page
        .getByRole("heading", { name: /^Public & Private/ })
        .locator("..");
      await expect(visibility).toContainText(
        /private-link holders|share-token/,
      );
      await expect(visibility).not.toContainText("private for your team only");

      const accounts = page
        .getByRole("heading", { name: "Public Counting, No Account" })
        .locator("..");
      await expect(accounts).toContainText("Signing in is required");
      await expect(accounts).toContainText(
        "public read-only or private counters",
      );
    });
  }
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
