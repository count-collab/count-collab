import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { fetchMock, gotoMock } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  gotoMock: vi.fn(),
}));
vi.mock("$app/navigation", () => ({ goto: gotoMock }));

import SpotlightSearch from "./SpotlightSearch.svelte";

const personal = {
  id: "counter-own",
  title: "Personal progress",
  description: null,
  count: 42,
  isAccessible: true,
};
const publicCounter = {
  id: "counter-public",
  title: "Public progress",
  description: "Community",
  count: -3,
  isAccessible: false,
};
const dashboard = {
  id: "dashboard-1",
  title: "Progress board",
  description: null,
  isAccessible: true,
  counterCount: 3,
};
const publicDashboard = {
  id: "dashboard-2",
  title: "Public board",
  description: null,
  isAccessible: false,
  counterCount: 2,
};

function respond(
  counters = [personal, publicCounter],
  dashboards = [dashboard, publicDashboard],
) {
  fetchMock.mockResolvedValue({
    ok: true,
    json: async () => ({ type: "all", counters, dashboards }),
  });
}

function lastRequest() {
  const call = fetchMock.mock.calls.at(-1);
  if (!call) throw new Error("No search request was made");
  return new URL(call[0], "http://localhost").searchParams;
}

beforeEach(() => {
  vi.clearAllMocks();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  gotoMock.mockResolvedValue(undefined);
  respond();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SpotlightSearch", () => {
  it("shows current values in accessible-before-public groups and focuses the input", async () => {
    render(SpotlightSearch, { open: true });
    const own = await screen.findByRole("group", { name: "Your counters" });
    expect(within(own).getByText("42")).toBeTruthy();
    const publicGroup = screen.getByRole("group", { name: "Public counters" });
    expect(within(publicGroup).getByText("-3")).toBeTruthy();
    expect(
      within(screen.getByRole("group", { name: "Your dashboards" })).getByText(
        "3",
      ),
    ).toBeTruthy();
    expect(
      within(
        screen.getByRole("group", { name: "Public dashboards" }),
      ).getByText("2"),
    ).toBeTruthy();
    const options = screen.getAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      expect.stringContaining("Personal progress"),
      expect.stringContaining("Progress board"),
      expect.stringContaining("Public progress"),
      expect.stringContaining("Public board"),
    ]);
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
  });

  it("debounces query changes without submitting a form", async () => {
    render(SpotlightSearch, { open: true });
    await screen.findByRole("option", { name: /Personal progress/ });
    const calls = fetchMock.mock.calls.length;
    const input = screen.getByRole("combobox");
    await fireEvent.input(input, { target: { value: "pr" } });
    await fireEvent.input(input, { target: { value: "progress" } });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(calls + 1));
    expect(lastRequest().get("q")).toBe("progress");
  });

  it("keeps previous results visible until the latest query finishes", async () => {
    let finishSearch: (response: unknown) => void = () => {};
    render(SpotlightSearch, { open: true });
    await screen.findByRole("option", { name: /Personal progress/ });
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finishSearch = resolve;
      }),
    );

    await fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "next" },
    });
    expect(
      screen.getByRole("option", { name: /Personal progress/ }),
    ).toBeTruthy();
    expect(screen.getByRole("status").textContent?.trim()).toBe("Searching...");
    expect(screen.getByRole("listbox").getAttribute("aria-busy")).toBe("true");
    await vi.waitFor(() => expect(lastRequest().get("q")).toBe("next"));

    finishSearch({
      ok: true,
      json: async () => ({
        type: "all",
        counters: [{ ...personal, title: "Next result" }],
        dashboards: [],
      }),
    });
    await screen.findByRole("option", { name: /Next result/ });
    expect(
      screen.queryByRole("option", { name: /Personal progress/ }),
    ).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("keeps previous results visible and reports a failed refresh", async () => {
    render(SpotlightSearch, { open: true });
    await screen.findByRole("option", { name: /Personal progress/ });
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503 });

    await fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "next" },
    });
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Search is unavailable",
    );
    expect(
      screen.getByRole("option", { name: /Personal progress/ }),
    ).toBeTruthy();
    expect(screen.getByRole("listbox").getAttribute("aria-busy")).toBe("false");
  });

  it("shows matching counters and dashboards without a type switch", async () => {
    render(SpotlightSearch, { open: true });
    await screen.findByRole("option", { name: /Personal progress/ });
    await fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "progress" },
    });
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        type: "all",
        counters: [personal],
        dashboards: [dashboard],
      }),
    });
    await vi.waitFor(() => expect(lastRequest().get("q")).toBe("progress"));
    const option = screen.getByRole("option", { name: /Progress board/ });
    expect(option.textContent).toContain("3 counters");
    expect(option.getAttribute("href")).toBe("/d/dashboard-1");
    expect(
      screen.getByRole("option", { name: /Personal progress/ }),
    ).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Search type" })).toBeNull();
    const params = lastRequest();
    expect(params.get("q")).toBe("progress");
    expect(params.get("type")).toBe("all");
  });

  it("discards a stale response after a newer search", async () => {
    let finishOld: (value: unknown) => void = () => {};
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finishOld = resolve;
      }),
    );
    render(SpotlightSearch, { open: true });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "new" },
    });
    await screen.findByRole("option", { name: /Personal progress/ });
    finishOld({
      ok: true,
      json: async () => ({
        type: "all",
        counters: [{ ...personal, title: "Stale counter" }],
        dashboards: [],
      }),
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole("option", { name: /Stale counter/ })).toBeNull();
  });

  it("displays loading, empty, and error states", async () => {
    respond([], []);
    render(SpotlightSearch, { open: true });
    expect(screen.getByRole("status").textContent?.trim()).toBe("Searching...");
    await screen.findByText("No counters or dashboards found.");
    fetchMock.mockResolvedValue({ ok: false, status: 503 });
    await fireEvent.input(screen.getByRole("combobox"), {
      target: { value: "retry" },
    });
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Search is unavailable",
    );
  });

  it("opens the selected result by keyboard", async () => {
    render(SpotlightSearch, { open: true });
    const first = await screen.findByRole("option", {
      name: /Personal progress/,
    });
    const input = screen.getByRole("combobox");
    await fireEvent.keyDown(input, { key: "Enter" });
    expect(gotoMock).toHaveBeenCalledWith(first.getAttribute("href"));
  });

  it("navigates between resource types even when IDs coincide", async () => {
    respond([personal], [{ ...dashboard, id: personal.id }]);
    render(SpotlightSearch, { open: true });
    const counter = await screen.findByRole("option", {
      name: /Personal progress/,
    });
    const board = screen.getByRole("option", { name: /Progress board/ });
    expect(counter.id).not.toBe(board.id);
    board.scrollIntoView = vi.fn();
    const input = screen.getByRole("combobox");
    await fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe(board.id);
    await fireEvent.keyDown(input, { key: "Enter" });
    expect(gotoMock).toHaveBeenCalledWith(`/d/${personal.id}`);
  });

  it("opens a clicked result and reports failed navigation", async () => {
    gotoMock.mockRejectedValue(new Error("Navigation failed"));
    render(SpotlightSearch, { open: true });
    const option = await screen.findByRole("option", {
      name: /Public progress/,
    });
    await fireEvent.click(option);
    expect(gotoMock).toHaveBeenCalledWith(option.getAttribute("href"));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Unable to open",
    );
  });

  it("does not request suggestions while closed", async () => {
    render(SpotlightSearch, { open: false });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
