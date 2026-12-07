import { cleanup, render, screen, within } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PageData } from "./$types";

vi.mock("$app/stores", async () => {
  const { readable } = await import("svelte/store");
  return { page: readable({ url: new URL("http://localhost/admin") }) };
});

const { default: Page } = await import("./+page.svelte");

const stats = {
  userCount: 186,
  counterCount: 365,
  dashboardCount: 30,
  teamCount: 7,
  growth: {
    users: { count: 186, last24Hours: 0, last7Days: 3, last30Days: 10 },
    counters: { count: 365, last24Hours: 2, last7Days: 8, last30Days: 24 },
    dashboards: { count: 30, last24Hours: 1, last7Days: 4, last30Days: 9 },
    teams: { count: 7, last24Hours: 0, last7Days: 1, last30Days: 2 },
  },
};

function renderPage() {
  return render(Page, {
    props: { data: { stats } as PageData },
  });
}

afterEach(cleanup);

describe("Admin overview", () => {
  it("shows each total and its additions over rolling time windows", () => {
    renderPage();

    for (const [label, entity, total, href] of [
      ["Total Users", "users", 186, "/admin/users"],
      ["Total Counters", "counters", 365, "/admin/counters"],
      ["Total Dashboards", "dashboards", 30, "/admin/dashboards"],
      ["Total Teams", "teams", 7, "/admin/teams"],
    ] as const) {
      const card = screen.getByRole("link", { name: new RegExp(label) });
      expect(card.getAttribute("href")).toBe(href);
      expect(within(card).getByText(total.toLocaleString())).toBeTruthy();

      for (const [key, period] of [
        ["last24Hours", "Last 24 hours"],
        ["last7Days", "Last 7 days"],
        ["last30Days", "Last 30 days"],
      ] as const) {
        const term = within(card).getByText(period);
        expect(term.nextElementSibling?.textContent?.trim()).toBe(
          `+${stats.growth[entity][key].toLocaleString()}`,
        );
      }
    }

  });

  it("updates totals and additions when server data changes", async () => {
    const { rerender } = renderPage();
    await rerender({
      data: {
        stats: {
          ...stats,
          userCount: 187,
          growth: {
            ...stats.growth,
            users: { count: 187, last24Hours: 1, last7Days: 4, last30Days: 11 },
          },
        },
      } as PageData,
    });

    const card = screen.getByRole("link", { name: /Total Users/ });
    expect(within(card).getByText("187")).toBeTruthy();
    expect(within(card).getByText("+11")).toBeTruthy();
    expect(within(card).queryByText("+0")).toBeNull();
  });
});
