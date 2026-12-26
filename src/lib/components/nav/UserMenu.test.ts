import { signOut } from "@auth/sveltekit/client";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mainDestinations } from "$lib/navigation";
import UserMenu from "./UserMenu.svelte";

const { navigation } = vi.hoisted(() => ({
  navigation: { finish: () => {} },
}));

vi.mock("@auth/sveltekit/client", () => ({ signOut: vi.fn() }));
vi.mock("$app/navigation", () => ({
  afterNavigate: (callback: () => void) => {
    navigation.finish = callback;
  },
}));
vi.mock("$app/state", () => ({
  page: { url: new URL("http://localhost/home") },
}));

const trigger = () => screen.getByRole("button", { name: "marvin" });

describe("UserMenu", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    render(UserMenu, {
      user: { username: "marvin" },
      destination: mainDestinations(true).after[1],
    });
    await fireEvent.click(trigger());
  });

  afterEach(cleanup);

  it("offers the admin area to admins only", async () => {
    expect(screen.queryByRole("link", { name: "Admin" })).toBeNull();

    cleanup();
    render(UserMenu, {
      user: { username: "marvin" },
      destination: mainDestinations(true).after[1],
      isAdmin: true,
    });
    await fireEvent.click(trigger());

    expect(
      screen.getByRole("link", { name: "Admin" }).getAttribute("href"),
    ).toBe("/admin");
  });

  it("offers Profile, Settings, the theme and sign-out", async () => {
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(
      screen.getByRole("link", { name: "Profile" }).getAttribute("href"),
    ).toBe("/me");
    expect(
      screen.getByRole("link", { name: "Settings" }).getAttribute("href"),
    ).toBe("/settings");

    await fireEvent.click(screen.getByRole("button", { name: "Theme: Auto" }));
    screen.getByRole("button", { name: "Theme: Light" });

    await fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(signOut).toHaveBeenCalledOnce();
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(window, { key: "Escape" })],
    ["a click outside", () => fireEvent.pointerDown(document.body)],
    ["navigation", () => navigation.finish()],
  ])("closes on %s", async (_, close) => {
    await close();
    await vi.waitFor(() =>
      expect(screen.queryByRole("link", { name: "Profile" })).toBeNull(),
    );
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });
});
