import { beforeEach, describe, expect, it, vi } from "vitest";

const { listPublicCounters, listPublicDashboards } = vi.hoisted(() => ({
  listPublicCounters: vi.fn(),
  listPublicDashboards: vi.fn(),
}));
vi.mock("$lib/server/counters", () => ({ listPublicCounters }));
vi.mock("$lib/server/dashboards", () => ({ listPublicDashboards }));

import { load as redirectCounters } from "../counters/+page.server";
import { load } from "./+page.server";

async function callLoad(search = "") {
  return (await load({
    depends: vi.fn(),
    url: new URL(`http://localhost/browse${search}`),
  } as never)) as { type: string; sort: string; page: number; totalPages: number };
}

beforeEach(() => {
  vi.clearAllMocks();
  listPublicCounters.mockResolvedValue({ items: [], total: 40 });
  listPublicDashboards.mockResolvedValue({ items: [], total: 3 });
});

describe("/browse load", () => {
  it("shows a short section of each type by default", async () => {
    const data = await callLoad("?q=tea&page=3&sort=newest");

    expect(data).toMatchObject({ type: "all", totalPages: 1 });
    expect(listPublicCounters).toHaveBeenCalledWith(8, "tea", 0, "popular");
    expect(listPublicDashboards).toHaveBeenCalledWith(8, "tea", 0);
  });

  it("sorts and paginates one type without loading the other", async () => {
    const data = await callLoad("?type=counters&sort=newest&page=2");

    expect(data).toMatchObject({ sort: "newest", page: 2, totalPages: 3 });
    expect(listPublicCounters).toHaveBeenCalledWith(16, "", 16, "newest");
    expect(listPublicDashboards).not.toHaveBeenCalled();
  });

  it("falls back for invalid values", async () => {
    const data = await callLoad("?type=x&sort=x&page=-1");
    expect(data).toMatchObject({ type: "all", sort: "popular", page: 1 });
  });
});

describe("/counters redirect", () => {
  it("keeps the search, sort and page", () => {
    expect(() =>
      redirectCounters({
        url: new URL("http://localhost/counters?q=a%26b&sort=newest&page=2&x=1"),
      } as never),
    ).toThrow(
      expect.objectContaining({
        status: 301,
        location: "/browse?type=counters&q=a%26b&sort=newest&page=2",
      }),
    );
  });
});
