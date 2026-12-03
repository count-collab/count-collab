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
