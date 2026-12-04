import { NextRequest } from "next/server";
import { jsonResponse, requireUser, withHandler } from "@/lib/server/auth";
import { getReadingHistory, clearReadingHistory } from "@/lib/server/data-access";

/** GET /api/profile/history — reading history. */
export const GET = withHandler(async () => {
  const me = await requireUser();
  const history = await getReadingHistory(me.id);
  return jsonResponse(history);
});

/** DELETE /api/profile/history — clear reading history. */
export const DELETE = withHandler(async () => {
  const me = await requireUser();
  await clearReadingHistory(me.id);
  return new Response(null, { status: 204 });
});
