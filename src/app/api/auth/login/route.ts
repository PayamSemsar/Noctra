import { NextRequest } from "next/server";
import { z } from "zod";
import {
  ApiError,
  authenticate,
  checkRateLimit,
  clientIp,
  createSession,
  jsonResponse,
  withHandler,
} from "@/lib/server/auth";

const Body = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const POST = withHandler(async (req: NextRequest) => {
  const ip = clientIp(req);
  const rl = checkRateLimit(`login:${ip}`, 10, 60_000);
  if (!rl.ok) throw new ApiError(429, "Too many login attempts. Try again in a minute.");

  const raw = await req.json().catch(() => null);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "Invalid email or password.");

  // Per-account throttle: the per-IP limit above only stops a single
  // source — this one blocks distributed brute-force aimed at one account.
  const acct = checkRateLimit(
    `login-acct:${parsed.data.email.toLowerCase()}`,
    8,
    15 * 60_000,
  );
  if (!acct.ok) {
    throw new ApiError(429, "Too many attempts for this account. Try again later.");
  }

  const user = await authenticate(parsed.data.email, parsed.data.password);
  if (!user) throw new ApiError(401, "Invalid email or password.");

  // Create a DB-backed session with device info.
  const ua = req.headers.get("user-agent") ?? undefined;
  await createSession(user.id, ua, ip);

  return jsonResponse({ user, token: "session-cookie" });
}, { rateLimit: { max: 10, windowMs: 60_000 }, csrf: false }); // login exempt from CSRF (no session yet)
