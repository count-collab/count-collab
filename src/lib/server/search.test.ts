import { beforeEach, describe, expect, it, vi } from "vitest";

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }));

vi.mock("$lib/db", async () => {
  const { drizzle } = await import("drizzle-orm/pg-proxy");
  return { db: drizzle((...args) => execute(...args)) };
});
vi.mock("$lib/server/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { SEARCH_LIMIT } from "$lib/search";
import { searchCounters } from "./counters";
import { searchDashboards } from "./dashboards";

beforeEach(() => {
  execute.mockReset();
  execute.mockResolvedValue({ rows: [] });
});

describe("resource search queries", () => {
  it.each([
    ["counters", searchCounters],
    ["dashboards", searchDashboards],
  ] as const)(
    "%s restricts anonymous searches to public resources without membership joins",
    async (table, search) => {
      await search(null, "progress");
      const [query, params] = execute.mock.calls[0] as [string, unknown[]];
      expect(query).toContain(`false or "${table}"."visibility_mode" in`);
      expect(query).not.toContain("left join");
      expect(query).not.toContain("owner_id");
      expect(query).not.toContain("user_id");
      expect(params).toContain("public");
      expect(params).not.toContain("private");
      expect(params.at(-1)).toBe(SEARCH_LIMIT);
      if (table === "dashboards") {
        expect(query).toContain('where "dashboard_id" = "dashboards"."id"');
      }
    },
  );

  it.each([
    ["counters", searchCounters, "counter_members", "counter_id"],
    ["dashboards", searchDashboards, "dashboard_members", "dashboard_id"],
  ] as const)(
    "%s uses scoped membership joins and ranks accessible resources first",
    async (table, search, members, resourceId) => {
      await search("search-user", " progress%_ ");
      const [query, params] = execute.mock.calls[0] as [string, unknown[]];

      expect(query).toContain(`left join "${members}"`);
      expect(query).toContain(`"${members}"."${resourceId}" = "${table}"."id"`);
      expect(query).toContain(`"${members}"."user_id" = $`);
      expect(query).toContain(
        `"team_members"."team_id" = "${table}"."team_id"`,
      );
      expect(query).toContain('"team_members"."user_id" = $');
      expect(query).toContain(`"${table}"."owner_id" = $`);
      expect(query).toContain(`"${table}"."team_id" is null`);
      expect(query).toContain(`"${members}"."user_id" is not null`);
      expect(query).toContain('"team_members"."user_id" is not null');
      expect(query).toContain(`"${table}"."visibility_mode" in`);
      expect(query).toMatch(/order by coalesce\(.+false\) desc/);
      expect(query).toContain(`"${table}"."title" ilike`);
      expect(query).toContain(`"${table}"."description" ilike`);
      expect(query).not.toContain("share_token");
      expect(query).not.toContain("union");
      expect(params).toContain("%progress\\%\\_%");
      expect(params).toContain("public");
      expect(params).not.toContain("private");
      expect(params.at(-1)).toBe(SEARCH_LIMIT);
    },
  );

  it("returns current counter values and includes read-only public counters", async () => {
    execute.mockResolvedValue({
      rows: [["counter-1", "Progress", null, -7, true]],
    });
    expect(await searchCounters("user-1", "Progress")).toEqual([
      {
        id: "counter-1",
        title: "Progress",
        description: null,
        count: -7,
        isAccessible: true,
      },
    ]);
    expect(execute.mock.calls[0][1]).toContain("public_readonly");
  });

  it("counts dashboard counters without selecting their private details", async () => {
    execute.mockResolvedValue({
      rows: [["dashboard-1", "Progress", null, false, "2"]],
    });
    expect(await searchDashboards("user-1", "Progress")).toEqual([
      {
        id: "dashboard-1",
        title: "Progress",
        description: null,
        isAccessible: false,
        counterCount: 2,
      },
    ]);
    const query = execute.mock.calls[0][0] as string;
    expect(query).toContain('count(distinct "dashboard_items"."counter_id")');
    expect(query).toContain(
      '"dashboard_items"."dashboard_id" = "dashboards"."id"',
    );
    expect(query).not.toContain('"counters"');
  });
});
