import { NextRequest } from "next/server";
import { z } from "zod";
import {
  ApiError,
  checkRateLimit,
  clientIp,
  getCurrentUser,
  jsonResponse,
  withHandler,
} from "@/lib/server/auth";
import { unlockChapter, verifyUnlockChallenge } from "@/lib/server/access";

const Body = z.object({
  adId: z.string().min(1),
  challenge: z.string().min(1),
});

/**
 * POST /api/manga/[id]/chapters/[chapterId]/unlock
 *
 * Server-side ad-unlock validation. Called after the client-side
 * countdown completes. The server:
 *   1. Requires authentication.
 *   2. Validates the chapter exists and is ad-gated.
 *   3. Checks/creates a persistent unlock record.
 *   4. Records the ad impression.
 *
 * The unlock is idempotent — replaying returns success without
 * re-counting the impression.
 *
 * Rate limit: 20 unlocks per 10 minutes per IP (prevents abuse).
 */
export const POST = withHandler(async (req: NextRequest, ctx) => {
  const ip = clientIp(req);
  const rl = checkRateLimit(`unlock:${ip}`, 20, 600_000); // 20 per 10 min
  if (!rl.ok) throw new ApiError(429, "Too many unlock attempts. Please slow down.");

  const { id, chapterId } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Sign in to unlock this chapter.");

  const raw = await req.json().catch(() => ({}));
  const parsed = Body.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "Invalid unlock challenge.");
  if (!verifyUnlockChallenge(parsed.data.challenge, user.id, id, chapterId)) {
    throw new ApiError(403, "Sponsor challenge expired or invalid.");
  }

  const result = await unlockChapter(id, chapterId, user.id, parsed.data.adId);
  if (!result.ok) throw new ApiError(403, result.message);

  return jsonResponse({ ok: true, message: result.message });
}, { rateLimit: { max: 20, windowMs: 600_000 } });
