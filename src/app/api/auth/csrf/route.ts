import { jsonResponse, withHandler, ensureCsrfCookie } from "@/lib/server/auth";

/** GET /api/auth/csrf — get or set the CSRF token cookie. */
export const GET = withHandler(async () => {
  const token = await ensureCsrfCookie();
  return jsonResponse({ token });
}, { csrf: false });
