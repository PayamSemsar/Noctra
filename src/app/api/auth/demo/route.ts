import { DEMO_ACCOUNTS_PUBLIC, DEMO_CREDENTIALS } from "@/lib/server/data";
import { jsonResponse, withHandler } from "@/lib/server/auth";

/**
 * GET /api/auth/demo — credentials for the auth-screen demo auto-fill.
 *
 * Returns the credential list ONLY while DEMO_MODE is active (dev, or
 * production explicitly opted in via DEMO_MODE=true). Otherwise it returns
 * an empty array and the client hides the demo panel — so a production
 * deployment never serves usable demo passwords.
 */
export const GET = withHandler(async () => {
  const passwords = new Map(DEMO_CREDENTIALS.map((c) => [c.email, c.password]));
  const accounts = DEMO_ACCOUNTS_PUBLIC.map((a) => ({
    ...a,
    password: passwords.get(a.email) ?? "",
  }));
  return jsonResponse(accounts);
});
