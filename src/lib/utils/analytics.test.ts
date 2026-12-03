import { describe, expect, it } from "vitest";
import { failureCategory } from "./analytics";

describe("failureCategory", () => {
  it.each([
    [400, "validation"],
    [401, "permission"],
    [403, "permission"],
    [404, "not_found"],
    [429, "rate_limit"],
    [500, "server"],
    [418, "other"],
  ] as const)("classifies HTTP %s as %s", (status, expected) => {
    expect(failureCategory(status)).toBe(expected);
  });
});
