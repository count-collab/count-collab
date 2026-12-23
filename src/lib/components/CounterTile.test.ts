import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/svelte";
import { get } from "svelte/store";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("posthog-js", () => ({ default: { capture: vi.fn() } }));
vi.mock("$app/environment", () => ({ browser: false }));

import { rateLimit } from "$lib/stores/ratelimit";
import CounterTile from "./CounterTile.svelte";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

function renderItem(
  counter: Record<string, unknown> = {},
  props: Record<string, unknown> = {},
) {
  render(CounterTile, {
    props: {
      counter: {
        id: "c-1",
        title: "Coffee",
        count: 5,
        visibilityMode: "private",
        counterMode: "both",
        ...counter,
      },
      canCount: true,
      source: "home",
      ...props,
    } as never,
  });
}

function respond(status: number, body: unknown) {
  fetchMock.mockResolvedValue({
    ok: status < 400,
    status,
    json: async () => body,
  });
}

const button = (name = "Add one to Coffee") =>
  screen.getByRole("button", { name }) as HTMLButtonElement;

describe("CounterTile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rateLimit.reset();
  });
  afterEach(() => cleanup());

  it("counts up without leaving the list", async () => {
    respond(200, { count: 6, cooldownSeconds: 0 });
    renderItem();
    expect(button().closest("a")).toBeNull();
    await fireEvent.click(button());

    expect(await screen.findByLabelText("6")).toBeTruthy();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ amount: 1 });
    expect(button().disabled).toBe(false);
  });

  it("subtracts for counters that only count down", async () => {
    respond(200, { count: 4, cooldownSeconds: 0 });
    renderItem({ counterMode: "decrement_only" });
    await fireEvent.click(button("Subtract one from Coffee"));

    expect(await screen.findByLabelText("4")).toBeTruthy();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ amount: -1 });
  });

  it("shows no button without permission", () => {
    renderItem({}, { canCount: false });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    ["increment_only", ["Add one to Coffee"]],
    ["decrement_only", ["Subtract one from Coffee"]],
    ["both", ["Subtract one from Coffee", "Add one to Coffee"]],
  ])("offers the directions of a %s counter", (counterMode, names) => {
    renderItem({ counterMode });
    expect(
      screen
        .getAllByRole("button")
        .map((element) => element.getAttribute("aria-label")),
    ).toEqual(names);
  });

  it("keeps the value and shows the wait when the server asks for one", async () => {
    respond(429, { retryAfterSeconds: 7 });
    renderItem();
    await fireEvent.click(button());

    await waitFor(() => expect(button().textContent).toContain("7s"));
    expect(button().disabled).toBe(true);
    expect(screen.getByLabelText("5")).toBeTruthy();
    // Private cooldowns don't block other counters
    expect(get(rateLimit).isLimited).toBe(false);
  });

  it("shares the cooldown between public counters", async () => {
    respond(200, { count: 6, cooldownSeconds: 5 });
    renderItem({ visibilityMode: "public" });
    renderItem({ id: "c-2", title: "Tea", visibilityMode: "public" });
    await fireEvent.click(button());

    await waitFor(() => expect(button().textContent).toContain("5s"));
    expect(button("Add one to Tea").disabled).toBe(true);
    expect(button("Add one to Tea").textContent).not.toContain("5s");
  });

  it("keeps the value and explains a failure", async () => {
    respond(403, { message: "Not allowed" });
    renderItem();
    await fireEvent.click(button());

    expect(await screen.findByText("Not allowed")).toBeTruthy();
    expect(screen.getByLabelText("5")).toBeTruthy();
  });
});
