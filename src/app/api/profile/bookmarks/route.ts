import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, jsonResponse, requireUser, withHandler } from "@/lib/server/auth";
import { getBookmarks, toggleBookmark } from "@/lib/server/data-access";

/** GET /api/profile/bookmarks — saved manga (full objects). */
export const GET = withHandler(async () => {
  const me = await requireUser();
  return jsonResponse(await getBookmarks(me.id));
});

const Body = z.object({ mangaId: z.string().min(1) });

/** POST /api/profile/bookmarks — toggle a bookmark. Returns the new id list. */
export const POST = withHandler(async (req: NextRequest) => {
  const me = await requireUser();
  const raw = await req.json().catch(() => null);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "mangaId required.");
  const mangaId = parsed.data.mangaId;
  const ids = await toggleBookmark(me.id, mangaId);
  return jsonResponse(ids);
});
