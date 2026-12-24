import { describe, expect, it } from "vitest";
import {
  canCountFromCollection,
  collectionHref,
  collectionLabel,
  parseCollectionFilter,
  parseCollectionTab,
} from "./collection";

describe("collection URL", () => {
  it("falls back to the counters tab and all items for unknown values", () => {
    expect(parseCollectionTab("nope")).toBe("counters");
    expect(parseCollectionTab("teams")).toBe("teams");
    expect(parseCollectionFilter("someone-elses-team", ["t-1"])).toBe("all");
    expect(parseCollectionFilter("t-1", ["t-1"])).toBe("t-1");
    expect(parseCollectionFilter("saved", [])).toBe("saved");
  });

  it("keeps default values out of the URL", () => {
    expect(collectionHref("counters")).toBe("/home");
    expect(collectionHref("dashboards", "saved")).toBe(
      "/home?tab=dashboards&filter=saved",
    );
  });
});

describe("collectionLabel", () => {
  const access = {
    isOwned: false,
    hasRole: true,
    teamName: null,
    ownerUsername: "anna",
  };

  it.each([
    ["owned", { isOwned: true, teamName: "Alpha" }, "Owned"],
    ["team", { teamName: "Alpha" }, "Alpha"],
    ["direct invitation", {}, "@anna"],
    ["direct invitation without owner", { ownerUsername: null }, "Shared"],
    ["saved", { hasRole: false }, "@anna"],
    ["saved team counter", { hasRole: false, teamName: "Alpha" }, "Alpha"],
    [
      "saved without owner",
      { hasRole: false, ownerUsername: null },
      "Saved",
    ],
  ])("%s", (_case, overrides, expected) => {
    expect(collectionLabel({ ...access, ...overrides }).text).toBe(expected);
  });
});

describe("canCountFromCollection", () => {
  const access = {
    visibilityMode: "private",
    isOwned: false,
    role: null,
    isSaved: false,
    canEditAny: false,
  } as const;

  it.each([
    ["public without a role", { visibilityMode: "public" }, true],
    ["read-only, saved", { visibilityMode: "public_readonly", isSaved: true }, false],
    ["read-only, incrementer", { visibilityMode: "public_readonly", role: "incrementer" }, true],
    ["private, saved", { isSaved: true }, true],
    ["private, saved viewer", { isSaved: true, role: "viewer" }, false],
    ["private, owned", { isOwned: true }, true],
    ["private, global editor", { role: "viewer", canEditAny: true }, true],
  ] as const)("%s: %s", (_case, overrides, expected) => {
    expect(canCountFromCollection({ ...access, ...overrides })).toBe(expected);
  });
});
