import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("$app/navigation", () => ({ goto: vi.fn() }));

import SearchLauncher from "./SearchLauncher.svelte";

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ type: "all", counters: [], dashboards: [] }),
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("SearchLauncher", () => {
  it("opens from the floating button, hides it, and restores focus after Escape", async () => {
    render(SearchLauncher);
    const trigger = screen.getByRole("button", {
      name: "Search counters and dashboards",
    });
    trigger.focus();
    await fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-hidden")).toBe("true");
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("combobox")),
    );
    const close = screen.getByRole("button", { name: "Close" });
    const last = screen.getByRole("combobox");
    await fireEvent.keyDown(last, { key: "Tab" });
    expect(document.activeElement).toBe(close);
    await fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
    await fireEvent.keyDown(window, { key: "Escape" });
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger.hasAttribute("aria-hidden")).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it.each([
    ["MacIntel", "metaKey", "ctrlKey"],
    ["Linux x86_64", "ctrlKey", "metaKey"],
  ])(
    "uses the platform shortcut on %s",
    async (platform, correct, incorrect) => {
      vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);
      render(SearchLauncher);
      await fireEvent.keyDown(window, { key: "k", [incorrect]: true });
      expect(screen.queryByRole("dialog")).toBeNull();
      await fireEvent.keyDown(window, { key: "k", [correct]: true });
      expect(screen.getByRole("dialog", { name: "Search" })).toBeTruthy();
    },
  );

  it.each(["input", "textarea", "select", "contenteditable"])(
    "ignores shortcuts in %s",
    async (kind) => {
      vi.spyOn(navigator, "platform", "get").mockReturnValue("Linux");
      render(SearchLauncher);
      const editable = document.createElement(
        kind === "contenteditable" ? "div" : kind,
      );
      if (kind === "contenteditable")
        editable.setAttribute("contenteditable", "true");
      document.body.append(editable);
      try {
        await fireEvent.keyDown(editable, { key: "k", ctrlKey: true });
        expect(screen.queryByRole("dialog")).toBeNull();
      } finally {
        editable.remove();
      }
    },
  );
});
