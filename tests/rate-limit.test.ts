/**
 * Tests for the rate limiter.
 */
import { describe, it, expect } from "vitest";
import { checkRateLimit } from "@/lib/server/utils";

describe("Rate limiting", () => {
  it("should allow requests under the limit", () => {
    const key = `test-allow-${Date.now()}`;
    for (let i = 0; i < 5; i++) {
      const result = checkRateLimit(key, 10, 60_000);
      expect(result.ok).toBe(true);
    }
  });

  it("should block requests over the limit", () => {
    const key = `test-block-${Date.now()}`;
    for (let i = 0; i < 10; i++) {
      checkRateLimit(key, 10, 60_000);
    }
    const result = checkRateLimit(key, 10, 60_000);
    expect(result.ok).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it("should track remaining count", () => {
    const key = `test-remaining-${Date.now()}`;
    const r1 = checkRateLimit(key, 5, 60_000);
    expect(r1.remaining).toBe(4);
    const r2 = checkRateLimit(key, 5, 60_000);
    expect(r2.remaining).toBe(3);
  });

  it("should use separate buckets per key", () => {
    const key1 = `test-sep1-${Date.now()}`;
    const key2 = `test-sep2-${Date.now()}`;
    for (let i = 0; i < 10; i++) {
      checkRateLimit(key1, 10, 60_000);
    }
    // key1 is exhausted, key2 should still work.
    const r = checkRateLimit(key2, 10, 60_000);
    expect(r.ok).toBe(true);
  });
});
