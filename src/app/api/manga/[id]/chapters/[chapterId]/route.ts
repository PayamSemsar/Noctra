import { NextRequest } from "next/server";
import { z } from "zod";
import {
  ApiError,
  getCurrentUser,
  jsonResponse,
  requireAdmin,
  sanitizeString,
  withHandler,
} from "@/lib/server/auth";
import { getChapterWithManga, addChapter, deleteChapter, incrementChapterViews, recordRead } from "@/lib/server/data-access";
import { checkChapterAccess } from "@/lib/server/access";
import { createUnlockChallenge } from "@/lib/server/access";

/**
 * GET /api/manga/[id]/chapters/[chapterId] — chapter metadata for the reader.
 *
 * This endpoint returns chapter metadata (NOT the page images). The
 * actual page images are delivered through the protected image endpoint
 * which enforces auth + access + watermarking.
 *
 * For ad-gated chapters, this endpoint returns the chapter metadata
 * with a `needsUnlock` flag if the user hasn't unlocked it yet. The
 * client then shows the AdGate UI. The actual page images are blocked
 * by the image endpoint until the user unlocks.
 */
export const GET = withHandler(async (_req: NextRequest, ctx) => {
  const { id, chapterId } = await ctx.params;

  const result = await getChapterWithManga(id, chapterId);
  if (!result) throw new ApiError(404, "Chapter not found.");

  const { chapter, manga } = result;

  // Check if user is signed in
  const user = await getCurrentUser();

  if (chapter.adGate && !user) {
    return jsonResponse({
      ...chapter,
      pages: [],
      needsUnlock: true,
    });
  }

  // If ad-gated, check access
  if (chapter.adGate && user) {
    const access = await checkChapterAccess(id, chapterId, user.id);
    if (!access.ok && access.needsUnlock) {
      // Return chapter metadata with needsUnlock flag — the client shows AdGate.
      return jsonResponse({
        ...chapter,
        pages: [], // Don't expose page URLs until unlocked
        needsUnlock: true,
        unlockChallenge: createUnlockChallenge(user.id, id, chapterId),
      });
    }
  }

  // Track reading history + increment views (only for authenticated users)
  if (user) {
    await incrementChapterViews(chapterId);
    await recordRead(user.id, id, chapterId);
  }

  // For the reader, return page references (page numbers, not URLs).
  // The reader will request images through the protected endpoint.
  const pageCount = chapter.pages?.length ?? chapter.pageCount ?? 0;
  const pageNumbers = Array.from({ length: pageCount || 8 }, (_, i) => i + 1);

  return jsonResponse({
    ...chapter,
    pages: pageNumbers.map((n) => `/api/manga/${id}/chapters/${chapterId}/pages/${n}`),
    needsUnlock: false,
  });
});

const AddBody = z.object({
  number: z.number().int().min(1),
  title: z.string().max(200).optional().default(""),
  adGate: z.boolean().default(true),
});

export const POST = withHandler(async (req: NextRequest, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const raw = await req.json().catch(() => null);
  const parsed = AddBody.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "Invalid chapter data.");
  const d = parsed.data;

  const ch = await addChapter(id, d.number, sanitizeString(d.title) || `Chapter ${d.number}`, d.adGate);
  return jsonResponse(ch, { status: 201 });
});

export const DELETE = withHandler(async (_req: NextRequest, ctx) => {
  await requireAdmin();
  const { id, chapterId } = await ctx.params;
  await deleteChapter(id, chapterId);
  return new Response(null, { status: 204 });
});
