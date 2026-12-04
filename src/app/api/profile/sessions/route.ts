import { jsonResponse, withHandler, requireUser, getSessionToken } from "@/lib/server/auth";
import { listSessions, revokeSession, revokeAllOtherSessions, type SessionInfo } from "@/lib/server/sessions";

/** GET /api/profile/sessions — list active sessions for the current user. */
export const GET = withHandler(async () => {
  const user = await requireUser();
  const token = await getSessionToken();
  const sessions = await listSessions(user.id, token);
  return jsonResponse({ sessions });
}, { requireAuth: true });

/** DELETE /api/profile/sessions — revoke all other sessions. */
export const DELETE = withHandler(async () => {
  const user = await requireUser();
  const token = await getSessionToken();
  await revokeAllOtherSessions(user.id, token);
  return jsonResponse({ ok: true });
}, { requireAuth: true });
