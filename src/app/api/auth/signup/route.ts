import { NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import {
  ApiError,
  checkRateLimit,
  clientIp,
  createSession,
  jsonResponse,
  withHandler,
  sanitizeString,
} from "@/lib/server/auth";
import { createUser, getUserByEmail } from "@/lib/server/data-access";

const Body = z.object({
  name: z.string().min(1).max(80),
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
});

export const POST = withHandler(async (req: NextRequest) => {
  const ip = clientIp(req);
  const rl = checkRateLimit(`signup:${ip}`, 5, 60_000);
  if (!rl.ok) throw new ApiError(429, "Too many sign-up attempts. Try again later.");

  const raw = await req.json().catch(() => null);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(400, "Please check your inputs. Password must be at least 8 characters.");
  }

  const name = sanitizeString(parsed.data.name);
  const email = parsed.data.email.toLowerCase();

  const existing = await getUserByEmail(email);
  if (existing) throw new ApiError(409, "An account with this email already exists.");

  const passwordHash = bcrypt.hashSync(parsed.data.password, 12);
  const rec = await createUser({ name, email, passwordHash });
  const { passwordHash: _, ...publicUser } = rec;

  const ua = req.headers.get("user-agent") ?? undefined;
  await createSession(rec.id, ua, ip);

  return jsonResponse({ user: publicUser, token: "session-cookie" }, { status: 201 });
}, { rateLimit: { max: 5, windowMs: 60_000 }, csrf: false });
