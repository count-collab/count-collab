import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  capture: vi.fn(),
  events: {} as {
    signIn?: (params: {
      user: { id?: string };
      account: { provider: string } | null;
    }) => Promise<void>;
  },
}));

vi.mock("@auth/drizzle-adapter", () => ({ DrizzleAdapter: vi.fn(() => ({})) }));
vi.mock("@auth/sveltekit", () => ({
  SvelteKitAuth: (config: { events: typeof mocks.events }) => {
    mocks.events = config.events;
    return { handle: vi.fn(), signIn: vi.fn(), signOut: vi.fn() };
  },
}));
vi.mock("$lib/db", () => ({ db: {} }));
vi.mock("$lib/server/socket-server", () => ({}));
vi.mock("$lib/server/posthog", () => ({
  getPostHogClient: () => ({ capture: mocks.capture }),
}));

await import("./auth");

describe("successful sign-in analytics", () => {
  it("uses the account ID and provider only after a successful sign-in", async () => {
    await mocks.events.signIn?.({
      user: { id: "user-1" },
      account: { provider: "google" },
    });
    expect(mocks.capture).toHaveBeenCalledWith({
      distinctId: "user-1",
      event: "sign_in_succeeded",
      properties: { provider: "google" },
    });
  });

  it("does not capture a sign-in without a user ID", async () => {
    mocks.capture.mockClear();
    await mocks.events.signIn?.({ user: {}, account: null });
    expect(mocks.capture).not.toHaveBeenCalled();
  });
});
