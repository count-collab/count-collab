// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockFetch, mockAdapter } = vi.hoisted(() => ({
  mockFetch: vi.fn(),
  mockAdapter: {
    getUserByAccount: vi.fn(),
    createSession: vi.fn(),
  },
}));

vi.mock("$env/dynamic/private", () => ({
  env: {
    AUTH_SECRET: "test-secret",
    AUTH_DISCORD_ID: "discord-client-id",
    AUTH_DISCORD_SECRET: "discord-client-secret",
  },
}));
vi.mock("$lib/db", () => ({ db: {} }));
vi.mock("$lib/server/events", () => ({ logEvent: vi.fn() }));
vi.mock("$lib/server/socket-server", () => ({}));
vi.mock("@auth/drizzle-adapter", () => ({
  DrizzleAdapter: () => ({
    createUser: vi.fn(),
    getUser: vi.fn(),
    getUserByEmail: vi.fn(),
    updateUser: vi.fn(),
    linkAccount: vi.fn(),
    getSessionAndUser: vi.fn(),
    updateSession: vi.fn(),
    deleteSession: vi.fn(),
    ...mockAdapter,
  }),
}));

import { authHandle } from "./auth";

const ORIGIN = "http://localhost:5173";
const TOKEN_URL = "https://discord.com/api/oauth2/token";
const USERINFO_URL = "https://discord.com/api/users/@me";

function handleAuth(request: Request) {
  const event = { request, url: new URL(request.url), locals: {} };
  return authHandle({
    event,
    resolve: () => new Response("not handled", { status: 404 }),
  } as unknown as Parameters<typeof authHandle>[0]);
}

/** Starts a Discord sign-in, then returns to the callback with the given issuer. */
async function signInWithDiscord(iss: string) {
  const signIn = await handleAuth(
    new Request(`${ORIGIN}/auth/signin/discord`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ callbackUrl: `${ORIGIN}/dashboard` }),
    }),
  );
  const cookie = signIn.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");

  const params = new URLSearchParams({ code: "discord-code", iss });
  const callback = await handleAuth(
    new Request(`${ORIGIN}/auth/callback/discord?${params}`, {
      headers: { cookie },
    }),
  );

  return {
    authorizationUrl: new URL(signIn.headers.get("location") ?? ""),
    callback,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", mockFetch);
  vi.spyOn(console, "error").mockImplementation(() => {});

  mockFetch.mockImplementation(async (input: string | URL | Request) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url === TOKEN_URL) {
      return Response.json({ access_token: "token", token_type: "Bearer" });
    }
    if (url === USERINFO_URL) {
      return Response.json({
        id: "80351110224678912",
        username: "nelly",
        discriminator: "0",
        avatar: null,
        email: "nelly@example.com",
        verified: true,
      });
    }
    throw new Error(`Unexpected request to ${url}`);
  });
  mockAdapter.getUserByAccount.mockResolvedValue({
    id: "user-1",
    email: "nelly@example.com",
    emailVerified: null,
  });
  mockAdapter.createSession.mockImplementation(async (session) => session);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Discord sign-in", () => {
  it("accepts a callback issued by Discord", async () => {
    const { authorizationUrl, callback } = await signInWithDiscord(
      "https://discord.com",
    );

    expect(authorizationUrl.origin + authorizationUrl.pathname).toBe(
      "https://discord.com/api/oauth2/authorize",
    );
    expect(authorizationUrl.searchParams.get("client_id")).toBe(
      "discord-client-id",
    );
    expect(console.error).not.toHaveBeenCalled();
    expect(callback.headers.get("location")).toBe(`${ORIGIN}/dashboard`);
    expect(mockAdapter.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-1" }),
    );
  });

  it.each(["https://evil.example", "https://authjs.dev"])(
    "rejects a callback issued by %s",
    async (iss) => {
      const { callback } = await signInWithDiscord(iss);

      expect(callback.headers.get("location") ?? "").not.toContain(
        "/dashboard",
      );
      expect(console.error).toHaveBeenCalledWith(
        expect.anything(),
        expect.stringContaining('unexpected "iss"'),
      );
      expect(mockFetch).not.toHaveBeenCalled();
      expect(mockAdapter.createSession).not.toHaveBeenCalled();
    },
  );
});
