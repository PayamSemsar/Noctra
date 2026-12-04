import { NextRequest } from "next/server";
import { ApiError, jsonResponse, requireUser, withHandler } from "@/lib/server/auth";
import { removeBookmark } from "@/lib/server/data-access";

/** DELETE /api/profile/bookmarks/[mangaId] — remove a bookmark. */
export const DELETE = withHandler(async (_req: NextRequest, ctx) => {
  const me = await requireUser();
  const { mangaId } = await ctx.params;
  await removeBookmark(me.id, mangaId);
  return new Response(null, { status: 204 });
});
