import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";

import Scoreboard from "./Scoreboard.svelte";

function entry(rank: number) {
  return {
    userId: `user-${rank}`,
    username: `name${rank}`,
    image: null,
    actionCount: 100 - rank,
    rank,
  };
}

const top = (length: number) => Array.from({ length }, (_, i) => entry(i + 1));
const rows = () =>
  screen
    .getAllByRole("listitem")
    .map((row) => row.textContent?.replace(/\s+/g, " ").trim());

describe("Scoreboard", () => {
  afterEach(cleanup);

  it("keeps your own entry visible with its real rank and highlights it", async () => {
    render(Scoreboard, {
      props: {
        scoreboard: [...top(20), entry(37)],
        currentUserId: "user-37",
      },
    });

    expect(rows()).toHaveLength(6);
    const own = screen.getAllByRole("listitem")[5];
    expect(own.getAttribute("aria-current")).toBe("true");
    expect(rows()[5]).toBe("#37 name37 (you) 63");

    await fireEvent.click(
      screen.getByRole("button", { name: "Show more contributors" }),
    );
    expect(rows()).toHaveLength(21);
  });

  it("does not repeat an entry that is already visible", () => {
    render(Scoreboard, {
      props: { scoreboard: top(8), currentUserId: "user-2" },
    });

    expect(rows()).toHaveLength(5);
    expect(rows()[1]).toContain("(you)");
  });

  it("offers no toggle when your entry is the only one beyond the first five", () => {
    render(Scoreboard, {
      props: { scoreboard: top(6), currentUserId: "user-6" },
    });

    expect(rows()).toHaveLength(6);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
