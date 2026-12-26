import { describe, expect, it, vi } from "vitest";
import { sanitizeCaptureResult } from "$lib/utils/redact";

const { initPosthog } = vi.hoisted(() => ({ initPosthog: vi.fn() }));

vi.mock("posthog-js", () => ({ default: { init: initPosthog } }));
vi.mock("$env/static/public", () => ({ PUBLIC_POSTHOG_PROJECT_TOKEN: "test" }));

import { init } from "./hooks.client";

describe("client analytics initialization", () => {
  // Changing cookieless_mode must go together with the PostHog project's
  // cookieless tracking setting, or client events are dropped at ingestion.
  it("captures cookieless through the same-origin ingest proxy", async () => {
    await init();

    expect(initPosthog).toHaveBeenCalledWith(
      "test",
      expect.objectContaining({
        api_host: "/ingest",
        cookieless_mode: "always",
        capture_exceptions: true,
        before_send: sanitizeCaptureResult,
      }),
    );
  });
});
