import { NextRequest } from "next/server";
import { ApiError, jsonResponse, requireUser, withHandler } from "@/lib/server/auth";
import { revokeSession } from "@/lib/server/sessions";

/** DELETE /api/profile/sessions/[sessionId] — revoke a specific session. */
export const DELETE = withHandler(async (_req: NextRequest, ctx) => {
  const user = await requireUser();
  const { sessionId } = await ctx.params;
  await revokeSession(sessionId, user.id);
  return jsonResponse({ ok: true });
}, { requireAuth: true });
