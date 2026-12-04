/**
 * Tests for the storage abstraction.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { promises as fs } from "fs";
import path from "path";
import { putObject, getObject, deleteObject, objectExists, pageStorageKey, chapterStoragePrefix } from "@/lib/server/storage/adapter";

const TEST_ROOT = path.join(process.cwd(), ".storage-test");

describe("Storage abstraction", () => {
  beforeAll(async () => {
    process.env.STORAGE_ROOT = TEST_ROOT;
    // Clean any previous test data.
    try { await fs.rm(TEST_ROOT, { recursive: true, force: true }); } catch {}
  });

  afterAll(async () => {
    try { await fs.rm(TEST_ROOT, { recursive: true, force: true }); } catch {}
  });

  it("should put and get an object", async () => {
    const key = "test/chapter1/page-1.webp";
    const data = Buffer.from("test-image-data");
    await putObject(key, data, "image/webp");

    const retrieved = await getObject(key);
    expect(retrieved).toBeInstanceOf(Buffer);
    expect(retrieved.toString()).toBe("test-image-data");
  });

  it("should check object existence", async () => {
    const key = "test/chapter1/page-2.webp";
    await putObject(key, Buffer.from("data"), "image/webp");
    expect(await objectExists(key)).toBe(true);
    expect(await objectExists("nonexistent/key")).toBe(false);
  });

  it("should delete an object", async () => {
    const key = "test/chapter1/page-3.webp";
    await putObject(key, Buffer.from("data"), "image/webp");
    expect(await objectExists(key)).toBe(true);
    await deleteObject(key);
    expect(await objectExists(key)).toBe(false);
  });

  it("should generate correct storage keys", () => {
    const key = pageStorageKey("manga-1", "chapter-1", 5, "webp");
    expect(key).toBe("chapters/manga-1/chapter-1/page-5.webp");
  });

  it("should generate correct chapter prefix", () => {
    const prefix = chapterStoragePrefix("manga-1", "chapter-1");
    expect(prefix).toBe("chapters/manga-1/chapter-1");
  });
});
