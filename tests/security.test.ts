import { describe, expect, it } from "vitest";
import { sanitizeString } from "@/lib/server/utils";
import {
  createUnlockChallenge,
  verifyUnlockChallenge,
} from "@/lib/server/access";
import { pageStorageKey, chapterStoragePrefix } from "@/lib/server/storage/adapter";

describe("Security regressions", () => {
  it("strips HTML and control characters from text", () => {
    expect(sanitizeString('<img src=x onerror=alert(1)>\nOwner\u0000')).toBe("Owner");
  });

  it("rejects unlock challenges for a different user or manga", () => {
    process.env.SESSION_SECRET = "security-test-secret";
    const challenge = createUnlockChallenge("u1", "m1", "c1");
    expect(verifyUnlockChallenge(challenge, "u1", "m1", "c1")).toBe(false);
    expect(verifyUnlockChallenge(challenge, "u2", "m1", "c1")).toBe(false);
    expect(verifyUnlockChallenge(challenge, "u1", "m2", "c1")).toBe(false);
  });

  it("generates bounded chapter storage keys and prefixes", () => {
    expect(pageStorageKey("m1", "c1", 3, "webp")).toBe(
      "chapters/m1/c1/page-3.webp",
    );
    expect(chapterStoragePrefix("m1", "c1")).toBe("chapters/m1/c1");
  });
});
