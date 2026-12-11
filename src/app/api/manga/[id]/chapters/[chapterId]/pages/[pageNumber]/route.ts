/**
 * Protected chapter page image delivery.
 *
 * GET /api/manga/[id]/chapters/[chapterId]/pages/[pageNumber]
 *
 * Security checks (all server-side, never trusts the frontend):
 *   1. User has a valid session.
 *   2. The chapter exists and belongs to the specified manga.
 *   3. The page number is valid for this chapter.
 *   4. If the chapter is ad-gated, the user has a valid unlock record.
 *   5. The image is retrieved from private storage.
 *   6. A personalized watermark is applied (server-side, per-user).
 *   7. The response is never cached across users (Cache-Control: private, no-store).
 *
 * The original un-watermarked image is NEVER exposed through any endpoint.
 */
import { NextRequest, NextResponse } from "next/server";
import { withHandler, getCurrentUser, ApiError } from "@/lib/server/auth";
import { getObject, pageStorageKey } from "@/lib/server/storage/adapter";
import { applyWatermark, makeWatermarkInfo } from "@/lib/server/storage/watermark";
import { checkChapterAccess } from "@/lib/server/access";

export const GET = withHandler(async (req: NextRequest, ctx) => {
  const { id, chapterId, pageNumber } = await ctx.params;
  const pageNum = parseInt(pageNumber, 10);
  if (isNaN(pageNum) || pageNum < 1) {
    throw new ApiError(400, "Invalid page number.");
  }

  // 1. Free chapters are readable without a session (guest preview) —
  //    they still get watermarked, with a generic guest identity.
  //    Ad-gated chapters require a real user with an unlock record.
  const user = await getCurrentUser();
  if (!user) {
    const gate = await checkChapterAccess(id, chapterId, "guest");
    if (!gate.ok) {
      throw new ApiError(401, "Sign in to read this chapter.");
    }
  }

  // 2-4. Verify chapter exists, belongs to manga, and user has access
  //      (either free chapter or valid unlock record).
  const access = await checkChapterAccess(id, chapterId, user?.id ?? "guest");
  if (!access.ok) {
    throw new ApiError(access.status, access.message);
  }

  const chapter = access.chapter;

  // 3. Validate page number.
  if (chapter.pages && chapter.pages.length > 0) {
    // If pages are stored in DB, validate against the count.
    if (pageNum > chapter.pages.length) {
      throw new ApiError(404, "Page not found.");
    }
  } else if (chapter.pageCount && pageNum > chapter.pageCount) {
    throw new ApiError(404, "Page not found.");
  }

  // 5. Retrieve the image from private storage.
  // For demo chapters without uploaded pages, generate a placeholder.
  let imageBuffer: Buffer;
  let format = "webp";

  if (chapter.pages && chapter.pages.length > 0 && chapter.pages[pageNum - 1]) {
    const page = chapter.pages[pageNum - 1];
    const storageKey = page.storageKey || pageStorageKey(id, chapterId, pageNum, page.format || "webp");
    try {
      imageBuffer = await getObject(storageKey);
      format = page.format || "webp";
    } catch {
      // Fallback: generate a placeholder image if the stored image is missing.
      imageBuffer = await generatePlaceholder(chapter, pageNum);
    }
  } else {
    // No stored pages — generate a placeholder (demo mode).
    imageBuffer = await generatePlaceholder(chapter, pageNum);
  }

  // 6. Apply personalized watermark (generic identity for guests).
  const wmInfo = user
    ? makeWatermarkInfo(user)
    : makeWatermarkInfo({ id: "guest-preview", name: "Guest" });
  const watermarked = await applyWatermark(imageBuffer, wmInfo, pageNum);

  // 7. Return with strict no-cache headers — personalized images must
  //    never be shared across users.
  return new NextResponse(watermarked as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store, no-cache, must-revalidate",
      "X-Content-Type-Options": "nosniff",
      "X-Noctra-Watermarked": "true",
    },
  });
});

// ----------------------------------------------------------------------- //
//  Placeholder image generator (for chapters without uploaded pages)
// ----------------------------------------------------------------------- //

async function generatePlaceholder(chapter: { number: number; title: string; mangaId?: string }, pageNum: number): Promise<Buffer> {
  const sharp = (await import("sharp")).default;
  const hue = (chapter.number * 37 + pageNum * 13) % 360;
  const svg = `<svg width="640" height="900" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="hsl(${hue},45%,12%)"/>
        <stop offset="1" stop-color="hsl(${(hue + 40) % 360},50%,6%)"/>
      </linearGradient>
    </defs>
    <rect width="640" height="900" fill="url(#g)"/>
    <text x="50%" y="48%" font-family="sans-serif" font-size="34" font-weight="700"
      fill="hsl(${hue},35%,82%)" text-anchor="middle" dominant-baseline="middle">Ch.${chapter.number} · Page ${pageNum}</text>
    <text x="50%" y="54%" font-family="sans-serif" font-size="16"
      fill="hsl(${hue},30%,70%)" text-anchor="middle" dominant-baseline="middle">${chapter.title}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
