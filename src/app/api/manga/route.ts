import { NextRequest } from "next/server";
import { jsonResponse, withHandler, checkETag } from "@/lib/server/auth";
import { listManga } from "@/lib/server/data-access";

/**
 * GET /api/manga — list/filter/sort the catalog with cursor-based pagination.
 *
 * Query params:
 *   q, kind, genre, status, featured, trending, sort (latest|rating|views|follows|az)
 *   cursor  — the last manga id from the previous page (cursor pagination)
 *   limit   — page size (default 50, max 100)
 */
export const GET = withHandler(async (req: NextRequest) => {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.toLowerCase();
  const kind = url.searchParams.get("kind") || undefined;
  const genre = url.searchParams.get("genre") || undefined;
  const status = url.searchParams.get("status") || undefined;
  const featured = url.searchParams.get("featured");
  const trending = url.searchParams.get("trending");
  const sort = url.searchParams.get("sort") || "latest";
  const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 1), 100);
  const cursor = url.searchParams.get("cursor") || undefined;

  const body = await listManga({
    q, kind, genre, status,
    featured: featured !== null ? featured === "true" : undefined,
    trending: trending !== null ? trending === "true" : undefined,
    sort, limit, cursor,
  });
  return jsonResponse(body);
});
