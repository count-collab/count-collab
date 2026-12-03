import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockListUserTeams, mockGetRateLimitConfig } = vi.hoisted(() => ({
  mockListUserTeams: vi.fn(),
  mockGetRateLimitConfig: vi.fn(),
}));

vi.mock("$lib/server/teams", () => ({
  listUserTeams: mockListUserTeams,
}));

vi.mock("$lib/server/ratelimit", () => ({
  getRateLimitConfig: mockGetRateLimitConfig,
}));

import { load } from "./+page.server";

function callLoad(userId: string | null, search = "") {
  return load({
    url: new URL(`http://localhost/create${search}`),
    locals: {
      auth: vi.fn(async () => (userId ? { user: { id: userId } } : null)),
    },
  } as unknown as Parameters<typeof load>[0]);
}

function userTeam(id: string, name: string, role: string) {
  return {
    id,
    name,
    description: null,
    createdAt: new Date(),
    role,
    memberCount: 3,
    counterCount: 2,
    dashboardCount: 1,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockListUserTeams.mockResolvedValue([]);
  mockGetRateLimitConfig.mockResolvedValue({
    creation: { maxRequests: 2, windowMs: 60000 },
    increment: { maxRequests: 1, windowMs: 30000 },
  });
});

describe("/create load", () => {
  it("returns no teams for anonymous users", async () => {
    expect(await callLoad(null, "?type=counter")).toEqual({
      preselectedType: "counter",
      teams: [],
      guestCounterLimits: {
        creation: { maxRequests: 2, windowMs: 60000 },
        increment: { maxRequests: 1, windowMs: 30000 },
        maxChange: 1,
        inactivityDays: 30,
      },
    });
    expect(mockListUserTeams).not.toHaveBeenCalled();
    expect(mockGetRateLimitConfig).toHaveBeenCalledWith(false);
  });

  it("uses configured guest limits rather than hardcoded cooldown defaults", async () => {
    mockGetRateLimitConfig.mockResolvedValue({
      creation: { maxRequests: 7, windowMs: 90000 },
      increment: { maxRequests: 1, windowMs: 12500 },
    });

    const result = await callLoad(null);
    expect(result?.guestCounterLimits).toMatchObject({
      creation: { maxRequests: 7, windowMs: 90000 },
      increment: { maxRequests: 1, windowMs: 12500 },
    });
  });

  it("does not load guest limits for signed-in users", async () => {
    const result = await callLoad("user-1");
    expect(result?.guestCounterLimits).toBeNull();
    expect(mockGetRateLimitConfig).not.toHaveBeenCalled();
  });

  it("surfaces failures to read configured limits", async () => {
    mockGetRateLimitConfig.mockRejectedValue(new Error("Settings unavailable"));
    await expect(callLoad(null)).rejects.toThrow("Settings unavailable");
  });

  it.each([
    ["?type=counter", "counter"],
    ["?type=dashboard", "dashboard"],
    ["?type=team", "team"],
    ["?type=bogus", null],
    ["", null],
  ])("logged-in %s -> %s", async (search, expected) => {
    const result = await callLoad("user-1", search);
    expect(result?.preselectedType).toBe(expected);
  });

  it("ignores type=team for anonymous users", async () => {
    const result = await callLoad(null, "?type=team");
    expect(result?.preselectedType).toBeNull();
  });

  it("returns only editor+ teams with stats, in listUserTeams order", async () => {
    mockListUserTeams.mockResolvedValue([
      userTeam("t-1", "Alpha", "owner"),
      userTeam("t-2", "Beta", "viewer"),
      userTeam("t-3", "Gamma", "editor"),
      userTeam("t-4", "Delta", "admin"),
    ]);

    const result = await callLoad("user-1");

    expect(mockListUserTeams).toHaveBeenCalledWith("user-1");
    expect(result?.teams).toEqual([
      {
        id: "t-1",
        name: "Alpha",
        role: "owner",
        memberCount: 3,
        counterCount: 2,
        dashboardCount: 1,
      },
      {
        id: "t-3",
        name: "Gamma",
        role: "editor",
        memberCount: 3,
        counterCount: 2,
        dashboardCount: 1,
      },
      {
        id: "t-4",
        name: "Delta",
        role: "admin",
        memberCount: 3,
        counterCount: 2,
        dashboardCount: 1,
      },
    ]);
  });
});
