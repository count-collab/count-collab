import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LeaveModal from "./LeaveModal.svelte";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

function renderModal() {
  const onleft = vi.fn();
  render(LeaveModal, {
    props: {
      open: true,
      type: "dashboard",
      entityId: "d-1",
      userId: "u-1",
      onleft,
    },
  });
  return onleft;
}

describe("LeaveModal", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("removes the membership and reports back", async () => {
    fetchMock.mockResolvedValue({ ok: true });
    const onleft = renderModal();
    await fireEvent.click(screen.getByRole("button", { name: "Leave" }));

    await waitFor(() => expect(onleft).toHaveBeenCalledOnce());
    expect(fetchMock).toHaveBeenCalledWith("/d/d-1/members/u-1", {
      method: "DELETE",
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("stays open and shows why leaving failed", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Forbidden" }),
    });
    const onleft = renderModal();
    await fireEvent.click(screen.getByRole("button", { name: "Leave" }));

    expect(await screen.findByText("Forbidden")).toBeTruthy();
    expect(onleft).not.toHaveBeenCalled();
  });
});
