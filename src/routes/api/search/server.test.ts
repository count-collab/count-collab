import { beforeEach, describe, expect, it, vi } from "vitest";
import { SEARCH_QUERY_MAX } from "$lib/search";

const { counters, dashboards } = vi.hoisted(() => ({
  counters: vi.fn(),
  dashboards: vi.fn(),
}));
vi.mock("$lib/server/counters", () => ({ searchCounters: counters }));
vi.mock("$lib/server/dashboards", () => ({ searchDashboards: dashboards }));
vi.mock("$lib/server/logger", () => ({ logger: { warn: vi.fn() } }));

import { GET } from "./+server";

function event(query = "", userId: string | null = "user-1") {
  return {
    url: new URL(`http://localhost/api/search${query}`),
    locals: {
      auth: async () => (userId ? { user: { id: userId } } : null),
    },
  } as Parameters<typeof GET>[0];
}

beforeEach(() => {
  vi.clearAllMocks();
  counters.mockResolvedValue([]);
  dashboards.mockResolvedValue([]);
});

describe("GET /api/search", () => {
  it("supports anonymous public searches without a user ID", async () => {
    const response = await GET(event("?type=all&q=Progress", null));
    expect(counters).toHaveBeenCalledWith(null, "Progress");
    expect(dashboards).toHaveBeenCalledWith(null, "Progress");
    expect(await response.json()).toEqual({
      type: "all",
      counters: [],
      dashboards: [],
    });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each(["?type=users", `?q=${"x".repeat(SEARCH_QUERY_MAX + 1)}`])(
    "rejects invalid input %s",
    async (query) => {
      await expect(GET(event(query))).rejects.toMatchObject({ status: 400 });
      expect(counters).not.toHaveBeenCalled();
      expect(dashboards).not.toHaveBeenCalled();
    },
  );

  it("returns counter suggestions with values and disables caching", async () => {
    const items = [
      {
        id: "counter-1",
        title: "Progress",
        description: null,
        count: 42,
        isAccessible: true,
      },
    ];
    counters.mockResolvedValue(items);
    const response = await GET(event("?type=counters&q=%20Progress%20"));
    expect(await response.json()).toEqual({ type: "counters", items });
    expect(counters).toHaveBeenCalledWith("user-1", "Progress");
    expect(dashboards).not.toHaveBeenCalled();
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("returns dashboard suggestions with counter counts", async () => {
    const items = [
      {
        id: "dashboard-1",
        title: "Progress",
        description: null,
        counterCount: 3,
        isAccessible: false,
      },
    ];
    dashboards.mockResolvedValue(items);
    const response = await GET(event("?type=dashboards&q=Progress"));
    expect(await response.json()).toEqual({ type: "dashboards", items });
    expect(dashboards).toHaveBeenCalledWith("user-1", "Progress");
    expect(counters).not.toHaveBeenCalled();
  });

  it("searches both resource types, including for an empty query", async () => {
    const counterItems = [{ id: "counter-1", count: 4 }];
    const dashboardItems = [{ id: "dashboard-1", counterCount: 2 }];
    counters.mockResolvedValue(counterItems);
    dashboards.mockResolvedValue(dashboardItems);
    const response = await GET(event("?type=all"));
    expect(counters).toHaveBeenCalledWith("user-1", "");
    expect(dashboards).toHaveBeenCalledWith("user-1", "");
    expect(await response.json()).toEqual({
      type: "all",
      counters: counterItems,
      dashboards: dashboardItems,
    });
  });

  it("preserves counter search as the default", async () => {
    await GET(event());
    expect(counters).toHaveBeenCalledWith("user-1", "");
    expect(dashboards).not.toHaveBeenCalled();
  });

  it("uses the same trimmed query for counters and dashboards", async () => {
    await GET(event("?type=all&q=%20Progress%20"));
    expect(counters).toHaveBeenCalledWith("user-1", "Progress");
    expect(dashboards).toHaveBeenCalledWith("user-1", "Progress");
  });

  it("uses the authenticated session rather than a client-supplied user ID", async () => {
    await GET(event("?type=all&userId=another-user"));
    expect(counters).toHaveBeenCalledWith("user-1", "");
    expect(dashboards).toHaveBeenCalledWith("user-1", "");
  });

  it("propagates failed queries rather than returning an empty success", async () => {
    counters.mockRejectedValue(new Error("Database unavailable"));
    await expect(GET(event())).rejects.toThrow("Database unavailable");
  });

  it("propagates dashboard failures in combined searches", async () => {
    dashboards.mockRejectedValue(new Error("Database unavailable"));
    await expect(GET(event("?type=all"))).rejects.toThrow(
      "Database unavailable",
    );
  });
});
