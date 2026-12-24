import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { invalidateAll, fetchMock } = vi.hoisted(() => ({
  invalidateAll: vi.fn(async () => {}),
  fetchMock: vi.fn(),
}));
vi.mock("$app/navigation", () => ({ invalidateAll, invalidate: vi.fn() }));
vi.stubGlobal("fetch", fetchMock);

import MoveDialog from "./MoveDialog.svelte";

const alpha = { id: "team-a", name: "Alpha", role: "owner" };
const beta = { id: "team-b", name: "Beta", role: "editor" };

function renderDialog(props: Record<string, unknown> = {}) {
  render(MoveDialog, {
    props: {
      open: true,
      type: "counter",
      entityId: "entity-1",
      isPrivate: true,
      team: null,
      targets: [alpha, beta],
      ...props,
    } as never,
  });
  return screen.getByRole("dialog");
}

const move = () =>
  fireEvent.click(screen.getByRole("button", { name: "Move" }));

function lastRequest() {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit];
  return { url, body: JSON.parse(init.body as string) };
}

describe("MoveDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({}) });
  });
  afterEach(() => cleanup());

  it("warns people who can't move it back, depending on the chosen team", async () => {
    const dialog = renderDialog();
    expect(dialog.textContent).toContain("Only team owners, like you");

    await fireEvent.click(screen.getByRole("radio", { name: /^Beta/ }));
    expect(dialog.textContent).toMatch(/won't be able to move it back/);
    expect(dialog.textContent).toMatch(/your role is\s+Editor/);

    await move();
    await waitFor(() => expect(invalidateAll).toHaveBeenCalled());
    expect(lastRequest()).toEqual({
      url: "/api/counters/entity-1/transfer",
      body: { teamId: "team-b" },
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("explains the consequences of moving out of a team", async () => {
    const dialog = renderDialog({ team: alpha, targets: [] });
    expect(dialog.textContent).toContain("Members of Alpha lose the access");
    expect(dialog.textContent).toContain("The current link stops working");

    await move();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(lastRequest().body).toEqual({ teamId: null });
  });

  it("does not mention the link of a public counter", () => {
    const dialog = renderDialog({ team: alpha, targets: [], isPrivate: false });
    expect(dialog.textContent).not.toContain("link stops working");
  });

  it("offers to create a team when there is none to move to", () => {
    renderDialog({ targets: [] });
    expect(
      screen.getByRole("link", { name: "Create a team" }).getAttribute("href"),
    ).toBe("/create?type=team");
    expect(screen.queryByRole("button", { name: "Move" })).toBeNull();
  });

  it("moves only the counters that stay selected", async () => {
    renderDialog({
      type: "dashboard",
      dashboardCounters: [
        { id: "c-1", title: "One", teamId: null, owned: true },
        { id: "c-2", title: "Two", teamId: null, owned: true },
        { id: "c-3", title: null, teamId: null, owned: false },
      ],
    });
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    await fireEvent.click(screen.getByRole("checkbox", { name: "Two" }));
    await move();

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(lastRequest().body).toEqual({
      teamId: "team-a",
      counterIds: ["c-1"],
    });
  });

  it("stays open and shows why moving failed", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      json: async () => ({ message: "Team not found" }),
    });
    renderDialog();
    await move();

    expect(await screen.findByText("Team not found")).toBeTruthy();
    expect(invalidateAll).not.toHaveBeenCalled();
  });
});
