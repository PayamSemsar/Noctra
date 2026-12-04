/**
 * Tests for the input sanitization helpers.
 */
import { describe, it, expect } from "vitest";
import { sanitizeString } from "@/lib/server/utils";

describe("Input sanitization", () => {
  it("should strip HTML tags", () => {
    expect(sanitizeString("<script>alert(1)</script>")).toBe("alert(1)");
    expect(sanitizeString("<b>hello</b>")).toBe("hello");
    expect(sanitizeString("<img src=x onerror=alert(1)>")).toBe("");
  });

  it("should strip control characters", () => {
    expect(sanitizeString("hello\x00world")).toBe("helloworld");
    expect(sanitizeString("hello\x07world")).toBe("helloworld");
    expect(sanitizeString("hello\x7fworld")).toBe("helloworld");
  });

  it("should trim whitespace", () => {
    expect(sanitizeString("  hello  ")).toBe("hello");
    expect(sanitizeString("\n\thello\n\t")).toBe("hello");
  });

  it("should handle empty input", () => {
    expect(sanitizeString("")).toBe("");
    expect(sanitizeString("   ")).toBe("");
  });

  it("should preserve normal text", () => {
    expect(sanitizeString("Crimson Blade Chronicles")).toBe("Crimson Blade Chronicles");
    expect(sanitizeString("Volume 1 — The Awakening")).toBe("Volume 1 — The Awakening");
  });
});
