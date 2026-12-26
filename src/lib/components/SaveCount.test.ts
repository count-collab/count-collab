import { cleanup, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";
import SaveCount from "./SaveCount.svelte";

describe("SaveCount", () => {
  afterEach(() => {
    cleanup();
  });

  it("shows the number and keeps the wording for screen readers", () => {
    render(SaveCount, { props: { count: 3 } });

    expect(screen.getByText("3").getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText("Saved by 3 people")).toBeTruthy();
  });

  it("uses the singular for one save", () => {
    render(SaveCount, { props: { count: 1 } });

    expect(screen.getByText("Saved by 1 person")).toBeTruthy();
  });

  it("renders nothing without saves", () => {
    const { container } = render(SaveCount, { props: { count: 0 } });

    expect(container.textContent?.trim()).toBe("");
  });
});
