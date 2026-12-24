import { beforeEach, expect, it, vi } from "vitest";

const { invalidate, invalidateAll, navigating } = vi.hoisted(() => ({
  invalidate: vi.fn(async () => {}),
  invalidateAll: vi.fn(async () => {}),
  navigating: { complete: null as Promise<void> | null },
}));
vi.mock("$app/navigation", () => ({ invalidate, invalidateAll }));
vi.mock("$app/state", () => ({ navigating }));

import { refreshLive } from "./live-refresh";

beforeEach(() => {
  vi.clearAllMocks();
  navigating.complete = null;
});

it("refreshes right away without a navigation", async () => {
  await refreshLive("counters:list");
  expect(invalidate).toHaveBeenCalledWith("counters:list");
  await refreshLive();
  expect(invalidateAll).toHaveBeenCalledOnce();
});

it("waits for a navigation, even one that is cancelled", async () => {
  let cancel = () => {};
  navigating.complete = new Promise((_, reject) => {
    cancel = () => reject(new Error("navigation aborted"));
  });
  const refresh = refreshLive("counters:list");
  await Promise.resolve();
  expect(invalidate).not.toHaveBeenCalled();

  cancel();
  await refresh;
  expect(invalidate).toHaveBeenCalledOnce();
});
