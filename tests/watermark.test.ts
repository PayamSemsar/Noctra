/**
 * Tests for the watermark system.
 *
 * These tests verify that the personalized watermark is correctly
 * applied to images and varies per user + page.
 */
import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { applyWatermark, makeWatermarkInfo } from "@/lib/server/storage/watermark";

// Generate a test image (100×100 solid color PNG).
async function testImage(w = 640, h = 900): Promise<Buffer> {
  return sharp({
    create: { width: w, height: h, channels: 3, background: { r: 50, g: 50, b: 80 } },
  })
    .png()
    .toBuffer();
}

describe("Watermark system", () => {
  it("should generate a WatermarkInfo from a user record", () => {
    const info = makeWatermarkInfo({ id: "u-abc123def456", name: "TestUser" });
    expect(info.username).toBe("TestUser");
    expect(info.userId).toBe("u-abc123def456");
    expect(info.userShortId).toBe("u-abc123");
    expect(info.timestamp).toBeGreaterThan(0);
  });

  it("should apply a watermark to an image", async () => {
    const img = await testImage();
    const info = makeWatermarkInfo({ id: "u-test12345678", name: "Reader" });
    const watermarked = await applyWatermark(img, info, 1);

    expect(watermarked).toBeInstanceOf(Buffer);
    expect(watermarked.length).toBeGreaterThan(0);

    // The watermarked image should be WebP format.
    const meta = await sharp(watermarked).metadata();
    expect(meta.format).toBe("webp");
  });

  it("should produce different watermarks for different users", async () => {
    const img = await testImage();
    const info1 = makeWatermarkInfo({ id: "user-aaa11111", name: "Alice" });
    const info2 = makeWatermarkInfo({ id: "user-bbb22222", name: "Bob" });

    const w1 = await applyWatermark(img, info1, 1);
    const w2 = await applyWatermark(img, info2, 1);

    // The watermarked images should differ (different watermark text/position).
    expect(w1.equals(w2)).toBe(false);
  });

  it("should produce different watermarks for different pages", async () => {
    const img = await testImage();
    const info = makeWatermarkInfo({ id: "user-ccc33333", name: "Carol" });

    const w1 = await applyWatermark(img, info, 1);
    const w2 = await applyWatermark(img, info, 5);

    // Different pages should have different watermark positions.
    expect(w1.equals(w2)).toBe(false);
  });

  it("should not include email or password in the watermark", async () => {
    const info = makeWatermarkInfo({ id: "u-sensitive123", name: "TestUser" });
    // The watermark info should NOT have email or password fields.
    expect((info as any).email).toBeUndefined();
    expect((info as any).password).toBeUndefined();
    expect((info as any).passwordHash).toBeUndefined();
  });
});
