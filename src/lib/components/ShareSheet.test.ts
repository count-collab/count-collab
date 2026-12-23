import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { capture } = vi.hoisted(() => ({ capture: vi.fn() }));
vi.mock("posthog-js", () => ({ default: { capture } }));

import ShareSheet from "./ShareSheet.svelte";

const URL_WITH_TOKEN = "http://localhost/c/c-1/secret-plans?token=tok123";
const writeText = vi.fn();
const share = vi.fn();

function setNavigator(props: Record<string, unknown>) {
  for (const [key, value] of Object.entries(props)) {
    Object.defineProperty(navigator, key, { value, configurable: true });
  }
}

function renderSheet(overrides: Record<string, unknown> = {}) {
  return render(ShareSheet, {
    props: {
      open: true,
      type: "counter",
      entityTitle: "Secret Plans",
      shareUrl: URL_WITH_TOKEN,
      visibilityMode: "private",
      isFullLink: true,
      role: "incrementer",
      ...overrides,
    } as never,
  });
}

describe("ShareSheet", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    writeText.mockResolvedValue(undefined);
    share.mockResolvedValue(undefined);
    setNavigator({ clipboard: { writeText }, share: undefined });
  });

  afterEach(() => {
    cleanup();
    setNavigator({ share: undefined });
  });

  it("copies the link and tracks it without title, link or token", async () => {
    renderSheet();
    expect(screen.queryByRole("button", { name: "Share link" })).toBeNull();

    await fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    expect(writeText).toHaveBeenCalledWith(URL_WITH_TOKEN);
    expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
    expect(capture).toHaveBeenCalledExactlyOnceWith("counter_shared", {
      method: "copy",
      visibility: "private",
      role: "incrementer",
      link: "full",
    });
  });

  it("explains a failed copy and does not track it", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    renderSheet();
    await fireEvent.click(screen.getByRole("button", { name: "Copy link" }));

    expect(await screen.findByText(/Couldn't copy/)).toBeTruthy();
    expect(capture).not.toHaveBeenCalled();
  });

  it("shares through the device menu when it is supported", async () => {
    setNavigator({ share });
    renderSheet({ type: "dashboard", isFullLink: false });
    await fireEvent.click(
      await screen.findByRole("button", { name: "Share link" }),
    );

    expect(share).toHaveBeenCalledWith({
      title: "Secret Plans",
      url: URL_WITH_TOKEN,
    });
    await waitFor(() =>
      expect(capture).toHaveBeenCalledExactlyOnceWith(
        "dashboard_shared",
        expect.objectContaining({ method: "share_menu", link: "limited" }),
      ),
    );
  });

  it.each([
    ["stays quiet when sharing is cancelled", "AbortError", false],
    ["suggests copying when sharing fails", "NotAllowedError", true],
  ])("%s", async (_label, name, showsError) => {
    share.mockRejectedValue(Object.assign(new Error("x"), { name }));
    setNavigator({ share });
    renderSheet();
    await fireEvent.click(
      await screen.findByRole("button", { name: "Share link" }),
    );
    await waitFor(() => expect(share).toHaveBeenCalled());
    await Promise.resolve();

    expect(screen.queryByText(/Copy the link instead/) !== null).toBe(
      showsError,
    );
    expect(capture).not.toHaveBeenCalled();
  });
});
