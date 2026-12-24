import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock SvelteKit modules
vi.mock("$app/environment", () => ({ browser: false }));
vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
  invalidate: vi.fn().mockResolvedValue(undefined),
  invalidateAll: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("$app/stores", async () => {
  const { readable } = await import("svelte/store");
  return {
    page: readable({
      url: new URL("http://localhost/c/test-counter-id/test-counter"),
    }),
  };
});

// Mock stores
vi.mock("$lib/stores/counters", () => ({
  onCounterUpdated: vi.fn(() => () => {}),
}));
vi.mock("$lib/stores/ratelimit", async () => {
  const { readable } = await import("svelte/store");
  return {
    rateLimit: readable({ isLimited: false, retryAfterSeconds: 0 }),
  };
});

// Stub global fetch for Sparkline
vi.stubGlobal(
  "fetch",
  vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([]) })),
);

// Import after mocks
const { default: Page } = await import("./+page.svelte");

function makePageData(overrides: Record<string, unknown> = {}) {
  return {
    counter: {
      id: "test-counter-id",
      title: "Test Counter",
      description: "A test counter",
      count: 42,
      isPublic: true,
      visibilityMode: "public",
      counterMode: "increment_only",
      ownerId: "owner-1",
      createdAt: "2025-06-15T10:30:00.000Z",
      updatedAt: "2026-03-20T14:00:00.000Z",
      lastActivityAt: "2026-03-20T14:00:00.000Z",
      shareToken: null,
    },
    history: [],
    canEdit: false,
    canDelete: false,
    canManage: false,
    canIncrement: true,
    isOwner: false,
    isMember: false,
    isDirectMember: false,
    isFollowing: false,
    followerCount: 0,
    ownerUsername: null,
    members: [],
    invitations: [],
    shareToken: null,
    hasValidToken: false,
    autoDeleteInfo: null,
    initialCooldownSeconds: 0,
    cooldownDuration: 5,
    userStats: null,
    counterStats: {
      thisWeek: 0,
      thisMonth: 0,
      thisQuarter: 0,
      thisYear: 0,
      total: 0,
      dailyBreakdown: [],
    },
    title: "Test Counter | Count Collab",
    description: "A test counter",
    ...overrides,
  };
}

describe("Counter detail page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("displays the counter title", () => {
    const { container } = render(Page, {
      props: { data: makePageData() as never },
    });
    expect(container.textContent).toContain("Test Counter");
  });

  it("shows all activity to signed-out visitors when the counter has activity", () => {
    render(Page, {
      props: {
        data: makePageData({
          counterStats: {
            thisWeek: 2,
            thisMonth: 2,
            thisQuarter: 2,
            thisYear: 2,
            total: 2,
            dailyBreakdown: [],
          },
        }) as never,
      },
    });

    expect(screen.getByText("All Activity")).toBeTruthy();
    expect(screen.getByText("2 total actions")).toBeTruthy();
  });

  it("displays the created-at date", () => {
    const { container } = render(Page, {
      props: { data: makePageData() as never },
    });
    const text = container.textContent ?? "";
    const expectedDate = new Date(
      "2025-06-15T10:30:00.000Z",
    ).toLocaleDateString();
    expect(text).toContain(`Created  ${expectedDate}`);
  });

  it("displays the updated-at datetime", () => {
    const { container } = render(Page, {
      props: { data: makePageData() as never },
    });
    const text = container.textContent ?? "";
    const expectedDateTime = new Date(
      "2026-03-20T14:00:00.000Z",
    ).toLocaleString();
    expect(text).toContain(`Updated ${expectedDateTime}`);
  });

  it("shows Public tag for public counters", () => {
    const { container } = render(Page, {
      props: { data: makePageData() as never },
    });
    expect(container.textContent).toContain("Public");
  });

  it("shows Private tag for private counters", () => {
    const { container } = render(Page, {
      props: {
        data: makePageData({
          counter: {
            ...makePageData().counter,
            visibilityMode: "private",
            isPublic: false,
          },
        }) as never,
      },
    });
    expect(container.textContent).toContain("Private");
  });

  it("shows separate Public and read-only badges", () => {
    render(Page, {
      props: {
        data: makePageData({
          counter: {
            ...makePageData().counter,
            visibilityMode: "public_readonly",
          },
          canIncrement: true,
        }) as never,
      },
    });

    expect(screen.getAllByText("Public").length).toBeGreaterThan(0);
    expect(screen.getAllByText("read-only").length).toBeGreaterThan(0);
  });

  it("disables increment controls and shows unavailable messaging when canIncrement is false", () => {
    render(Page, {
      props: {
        data: makePageData({
          counter: {
            ...makePageData().counter,
            visibilityMode: "public_readonly",
          },
          canIncrement: false,
        }) as never,
      },
    });

    const button = screen.getByRole("button", {
      name: "Increment counter",
    });
    expect(button.hasAttribute("disabled")).toBe(true);
    expect(
      screen.getAllByText(
        "Anyone can view. Only invited members can increment.",
      ).length,
    ).toBeGreaterThan(0);
  });

  it("renders the incrementer role label in the members list", async () => {
    render(Page, {
      props: {
        data: makePageData({
          canManage: true,
          members: [
            {
              id: "member-1",
              userId: "user-2",
              username: "alice",
              name: null,
              image: null,
              role: "incrementer",
            },
          ],
        }) as never,
      },
    });

    await fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await fireEvent.click(
      screen.getByRole("button", { name: "People with access" }),
    );

    expect(screen.queryByRole("dialog", { name: "Share counter" })).toBeNull();
    expect(screen.getByText("alice")).toBeTruthy();
    expect(screen.getAllByText("Incrementer").length).toBeGreaterThan(0);
  });

  it("lets visitors without a role share, but not manage people", async () => {
    render(Page, { props: { data: makePageData() as never } });

    await fireEvent.click(screen.getByRole("button", { name: "Share" }));

    expect(screen.getByText("Anyone can view and count.")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "People with access" }),
    ).toBeNull();
  });

  it.each([
    ["tok123", "?token=tok123", /Anyone with this link can view and count/],
    [null, "", /only works for people who already have access/],
  ])("shares a private link with token %s", async (shareToken, query, text) => {
    const counter = { ...makePageData().counter, visibilityMode: "private" };
    render(Page, {
      props: {
        data: makePageData({ counter, shareToken, isMember: true }) as never,
      },
    });

    await fireEvent.click(screen.getByRole("button", { name: "Share" }));

    expect(screen.getByTestId("share-url").textContent?.trim()).toBe(
      `/c/test-counter-id/test-counter${query}`,
    );
    expect(screen.getByText(text)).toBeTruthy();
  });

  it("offers Leave to direct members only", async () => {
    const session = { user: { id: "user-2" } };
    const { unmount } = render(Page, {
      props: {
        data: makePageData({ session, isMember: true }) as never,
      },
    });
    expect(screen.queryByRole("button", { name: "Leave" })).toBeNull();
    unmount();

    render(Page, {
      props: {
        data: makePageData({
          session,
          isMember: true,
          isDirectMember: true,
        }) as never,
      },
    });
    await fireEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(screen.getByRole("dialog", { name: "Leave counter?" })).toBeTruthy();
  });

  it("closes the share modal when Escape is pressed", async () => {
    render(Page, {
      props: { data: makePageData({ canManage: true }) as never },
    });

    await fireEvent.click(screen.getByRole("button", { name: "Share" }));

    expect(screen.getByRole("dialog", { name: "Share counter" })).toBeTruthy();

    await fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: "Share counter" })).toBeNull();
  });

  it("keeps Edit, Move to team and Delete in the actions menu", async () => {
    render(Page, {
      props: {
        data: makePageData({
          canEdit: true,
          canTransfer: true,
          canDelete: true,
        }) as never,
      },
    });
    const items = ["Edit", "Move to team", "Delete"];
    const trigger = screen.getByRole("button", { name: "Counter actions" });
    for (const name of items) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }

    await fireEvent.click(trigger);
    for (const name of items) screen.getByRole("button", { name });

    await fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes the delete confirmation modal when Escape is pressed", async () => {
    render(Page, {
      props: { data: makePageData({ canDelete: true }) as never },
    });

    await fireEvent.click(
      screen.getByRole("button", { name: "Counter actions" }),
    );
    await fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(
      screen.getByRole("dialog", { name: "Delete Counter?" }),
    ).toBeTruthy();

    await fireEvent.keyDown(window, { key: "Escape" });

    expect(
      screen.queryByRole("dialog", { name: "Delete Counter?" }),
    ).toBeNull();
  });

  it("shows Owner tag when user is owner", () => {
    const { container } = render(Page, {
      props: { data: makePageData({ isOwner: true }) as never },
    });
    expect(container.textContent).toContain("Owner");
  });

  it("does not show Owner tag when user is not owner", () => {
    const { container } = render(Page, {
      props: { data: makePageData({ isOwner: false }) as never },
    });
    expect(container.textContent).not.toContain("Owner");
  });

  it("displays owner username when ownerUsername is provided", () => {
    const { container } = render(Page, {
      props: { data: makePageData({ ownerUsername: "janedoe" }) as never },
    });
    expect(container.textContent).toContain("by");
    expect(container.textContent).toContain("@janedoe");
  });

  it("does not display owner attribution when ownerUsername is null", () => {
    const { container } = render(Page, {
      props: { data: makePageData({ ownerUsername: null }) as never },
    });
    expect(container.textContent).not.toContain("by");
    expect(container.textContent).not.toContain("@");
  });

  it("does not show inactivity warning for owned counters", () => {
    const { container } = render(Page, {
      props: { data: makePageData({ autoDeleteInfo: null }) as never },
    });
    expect(container.textContent).not.toContain("Inactive");
    expect(container.textContent).not.toContain("auto-deletes");
  });

  it("does not show inactivity warning when counter is active", () => {
    const { container } = render(Page, {
      props: {
        data: makePageData({
          autoDeleteInfo: {
            inactiveDays: 3,
            daysUntilDeletion: 27,
            deletionDate: "2026-06-01T00:00:00.000Z",
            showWarning: false,
          },
        }) as never,
      },
    });
    expect(container.textContent).not.toContain("Inactive");
    expect(container.textContent).not.toContain("auto-deletes");
  });

  it("shows inactivity warning after 7 days", () => {
    const { container } = render(Page, {
      props: {
        data: makePageData({
          autoDeleteInfo: {
            inactiveDays: 12,
            daysUntilDeletion: 18,
            deletionDate: "2026-06-01T00:00:00.000Z",
            showWarning: true,
          },
        }) as never,
      },
    });
    const text = container.textContent ?? "";
    expect(text).toContain("Inactive");
    expect(text).toContain("auto-deletes in 18 days");
  });

  it("shows tomorrow warning when 1 day left", () => {
    const { container } = render(Page, {
      props: {
        data: makePageData({
          autoDeleteInfo: {
            inactiveDays: 29,
            daysUntilDeletion: 1,
            deletionDate: "2026-06-01T00:00:00.000Z",
            showWarning: true,
          },
        }) as never,
      },
    });
    const text = container.textContent ?? "";
    expect(text).toContain("auto-deletes tomorrow");
  });

  it("shows scheduled for deletion when 0 days left", () => {
    const { container } = render(Page, {
      props: {
        data: makePageData({
          autoDeleteInfo: {
            inactiveDays: 30,
            daysUntilDeletion: 0,
            deletionDate: "2026-06-01T00:00:00.000Z",
            showWarning: true,
          },
        }) as never,
      },
    });
    const text = container.textContent ?? "";
    expect(text).toContain("scheduled for deletion");
  });

  describe("teams", () => {
    const team = { id: "team-1", name: "Alpha" };

    it("shows the team as owner with a link when the user has a team role", () => {
      const { container } = render(Page, {
        props: {
          data: makePageData({
            team,
            teamRole: "viewer",
            ownerUsername: "janedoe",
          }) as never,
        },
      });

      expect(container.textContent).toContain("Team:");
      const link = screen.getByRole("link", { name: "Alpha" });
      expect(link.getAttribute("href")).toBe("/t/team-1");
      expect(container.textContent).not.toContain("@janedoe");
    });

    it("shows the team name as plain text when the user has no team role", () => {
      const { container } = render(Page, {
        props: { data: makePageData({ team, teamRole: null }) as never },
      });

      expect(container.textContent).toContain("Team:");
      expect(screen.getByText("Alpha")).toBeTruthy();
      expect(screen.queryByRole("link", { name: "Alpha" })).toBeNull();
    });

    it("offers moving a personal counter to a team in the page actions", async () => {
      render(Page, {
        props: {
          data: makePageData({
            canTransfer: true,
            transferTargets: [{ id: "team-2", name: "Beta", role: "editor" }],
          }) as never,
        },
      });

      await fireEvent.click(
        screen.getByRole("button", { name: "Counter actions" }),
      );
      await fireEvent.click(
        screen.getByRole("button", { name: "Move to team" }),
      );

      const dialog = screen.getByRole("dialog", { name: "Move to team" });
      expect(dialog.textContent).toContain("Beta");
    });

    it("offers no move without permission", async () => {
      render(Page, {
        props: {
          data: makePageData({
            canEdit: true,
            canTransfer: false,
            team,
            teamRole: "admin",
          }) as never,
        },
      });

      await fireEvent.click(
        screen.getByRole("button", { name: "Counter actions" }),
      );
      expect(screen.queryByRole("button", { name: /^Move/ })).toBeNull();
    });

    it("does not call moving a team counter a move to team", async () => {
      render(Page, {
        props: {
          data: makePageData({
            canTransfer: true,
            transferTargets: [],
            team,
            teamRole: "owner",
          }) as never,
        },
      });

      await fireEvent.click(
        screen.getByRole("button", { name: "Counter actions" }),
      );
      await fireEvent.click(screen.getByRole("button", { name: "Move to…" }));

      screen.getByRole("dialog", { name: "Move counter" });
    });
  });
});
