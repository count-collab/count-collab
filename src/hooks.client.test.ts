import { describe, expect, it, vi } from "vitest";
import { sanitizeCaptureResult } from "$lib/utils/redact";

const { initPosthog } = vi.hoisted(() => ({ initPosthog: vi.fn() }));

vi.mock("posthog-js", () => ({ default: { init: initPosthog } }));
vi.mock("$env/static/public", () => ({ PUBLIC_POSTHOG_PROJECT_TOKEN: "test" }));

import { init } from "./hooks.client";

describe("client analytics initialization", () => {
  it("enables automatic interaction and exception capture with the existing sanitizer", async () => {
    await init();

    expect(initPosthog).toHaveBeenCalledWith(
      "test",
      expect.objectContaining({
        autocapture: true,
        capture_exceptions: true,
        before_send: sanitizeCaptureResult,
      }),
    );
  });
});
