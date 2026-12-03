import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { capture, fetchMock } = vi.hoisted(() => ({
  capture: vi.fn(),
  fetchMock: vi.fn(),
}));

vi.mock("posthog-js", () => ({ default: { capture } }));
vi.mock("$app/environment", () => ({ browser: false }));
vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
  invalidate: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("$app/stores", async () => {
  const { readable } = await import("svelte/store");
  return { page: readable({ url: new URL("http://localhost/d/dashboard-1") }) };
});
vi.mock("$lib/stores/ratelimit", async () => {
  const { readable } = await import("svelte/store");
  return { rateLimit: readable({ isLimited: false, retryAfterSeconds: 0 }) };
});
vi.stubGlobal("fetch", fetchMock);

const { default: Page } = await import("./+page.svelte");

function renderPage() {
  return render(Page, {
    props: {
      data: {
        dashboard: {
          id: "dashboard-1",
          title: "Dashboard",
          visibilityMode: "public",
          gridColumns: 2,
          createdAt: "2026-01-01",
          updatedAt: "2026-01-01",
        },
        items: [
          {
            item: {
              id: 1,
              counterId: "counter-1",
              positionX: 0,
              positionY: 0,
              sizeColumns: 1,
              sizeRows: 1,
            },
            counter: {
              id: "counter-1",
              title: "Private title",
              count: 2,
              counterMode: "both",
            },
            canIncrement: true,
          },
        ],
        ownedCounterIdsOnDashboard: [],
        members: [],
        invitations: [],
        transferTargets: [],
        session: null,
        team: null,
        teamRole: null,
      } as never,
    },
  });
}

describe("Dashboard counter analytics", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("reports a successful dashboard decrement and reached goals", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        count: 1,
        updatedAt: "2026-01-01",
        cooldownSeconds: 0,
        reachedGoalIds: [4],
      }),
    });
    renderPage();
    await fireEvent.click(
      screen.getByRole("button", { name: "Decrement Private title" }),
    );
    await waitFor(() =>
      expect(capture).toHaveBeenCalledWith("counter_changed", {
        counter_id: "counter-1",
        direction: "decrement",
        entry_point: "dashboard",
      }),
    );
    expect(capture).toHaveBeenCalledWith("goal_reached", {
      counter_id: "counter-1",
      goal_id: 4,
    });
    expect(JSON.stringify(capture.mock.calls)).not.toContain("Private title");
  });

  it("reports rejection without a success event", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ error: "Forbidden" }),
    });
    renderPage();
    await fireEvent.click(
      screen.getByRole("button", { name: "Increment Private title" }),
    );
    await waitFor(() =>
      expect(capture).toHaveBeenCalledWith("counter_change_failed", {
        entry_point: "dashboard",
        reason: "permission",
      }),
    );
    expect(capture).not.toHaveBeenCalledWith(
      "counter_changed",
      expect.anything(),
    );
  });
});
