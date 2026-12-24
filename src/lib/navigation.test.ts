import { describe, expect, it } from "vitest";
import {
  bottomBarPath,
  formatBadge,
  isCurrentDestination,
  mainDestinations,
} from "./navigation";

const labels = (isSignedIn: boolean) => {
  const { before, after } = mainDestinations(isSignedIn);
  return [...before, ...after].map((destination) => destination.label);
};

describe("navigation", () => {
  it("swaps Me for Sign in when signed out", () => {
    expect(labels(true)).toEqual(["Home", "Browse", "Activity", "Me"]);
    expect(labels(false)).toEqual(["Home", "Browse", "Activity", "Sign in"]);
  });

  it("marks Me for settings and admin pages, but not for similar paths", () => {
    const me = mainDestinations(true).after[1];
    expect(isCurrentDestination(me, "/me")).toBe(true);
    expect(isCurrentDestination(me, "/settings")).toBe(true);
    expect(isCurrentDestination(me, "/admin/users")).toBe(true);
    expect(isCurrentDestination(me, "/metrics")).toBe(false);
  });

  it("marks Activity on the sign-in page only when it led there", () => {
    const path = (url: string) =>
      bottomBarPath(new URL(url, "http://localhost"));

    expect(path("/login?redirectTo=%2Factivity")).toBe("/activity");
    expect(path("/login")).toBe("/login");
    expect(path("/login?redirectTo=%2Fcreate")).toBe("/login");
  });

  it("shortens large badge numbers", () => {
    expect(formatBadge(9)).toBe("9");
    expect(formatBadge(10)).toBe("9+");
  });
});
