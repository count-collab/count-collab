import { cleanup, render, screen, within } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildInfo } from "$lib/server/build-info.generated";
import type { PageData } from "./$types";

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
  invalidateAll: vi.fn(),
}));

vi.mock("$app/stores", async () => {
  const { readable } = await import("svelte/store");
  return {
    page: readable({ url: new URL("http://localhost/admin/users/user-1") }),
  };
});

const { default: Page } = await import("./+page.svelte");

const team = {
  id: "team-1",
  name: "Shared team",
  description: null,
  joinRole: "viewer",
  createdBy: "other-user",
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
  role: "editor",
  memberCount: 4,
  counterCount: 12,
  dashboardCount: 6,
} as const;

const data = {
  session: { user: { id: "admin" }, expires: "2027-01-01" },
  isAdmin: true,
  pendingInvitationCount: 0,
  buildInfo: { version: buildInfo.version, commit: buildInfo.commit },
  detail: {
    user: {
      id: "user-1",
      username: "testuser",
      email: "test@example.com",
      image: null,
      roleName: "user",
      roleId: 1,
      createdAt: new Date("2026-01-01"),
    },
    actionCount: 25,
    ownedCounters: [],
    ownedDashboards: [],
    teams: [team],
    growth: {
      actions: { count: 25, last24Hours: 2, last7Days: 8, last30Days: 20 },
      counters: { count: 0, last24Hours: 0, last7Days: 0, last30Days: 0 },
      dashboards: { count: 0, last24Hours: 0, last7Days: 0, last30Days: 0 },
      teams: { count: 1, last24Hours: 0, last7Days: 1, last30Days: 1 },
    },
  },
  allRoles: [],
  soleOwnedTeams: [],
} satisfies PageData;

afterEach(cleanup);

describe("Admin user details", () => {
  it("shows team memberships including non-owner roles and resource counts", () => {
    render(Page, { props: { data } });
    const link = screen.getByRole("link", { name: "Shared team" });
    expect(link.getAttribute("href")).toBe("/t/team-1");
    const row = link.closest("tr");
    expect(row).not.toBeNull();
    if (!row) throw new Error("Missing team row");
    for (const value of ["editor", "4", "12", "6"]) {
      expect(within(row).getByText(value)).toBeTruthy();
    }
  });

  it("shows all four categories with their rolling activity windows", () => {
    render(Page, { props: { data } });
    for (const [label, entity, activityLabel, total] of [
      ["Total Actions", "actions", "Performed", 25],
      ["Counters Owned", "counters", "Created", 0],
      ["Dashboards Owned", "dashboards", "Created", 0],
      ["Team Memberships", "teams", "Joined", 1],
    ] as const) {
      const card = screen.getByText(label).closest<HTMLElement>(".relative");
      if (!card) throw new Error(`Missing ${label} card`);
      expect(within(card).getByText(String(total))).toBeTruthy();
      expect(within(card).getByText(activityLabel)).toBeTruthy();
      for (const [key, period] of [
        ["last24Hours", "Last 24 hours"],
        ["last7Days", "Last 7 days"],
        ["last30Days", "Last 30 days"],
      ] as const) {
        const term = within(card).getByText(period);
        expect(term.nextElementSibling?.textContent?.trim()).toBe(
          `+${data.detail.growth[entity][key]}`,
        );
      }
    }
  });

  it("updates membership details and totals when server data changes", async () => {
    const { rerender } = render(Page, { props: { data } });
    await rerender({
      data: {
        ...data,
        detail: {
          ...data.detail,
          teams: [],
          growth: {
            ...data.detail.growth,
            teams: { count: 0, last24Hours: 0, last7Days: 0, last30Days: 0 },
          },
        },
      },
    });
    expect(screen.getByText("No team memberships")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Shared team" })).toBeNull();
  });
});
