import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, jsonResponse, requireAdmin, sanitizeString, withHandler } from "@/lib/server/auth";
import { getAdById, updateAd, deleteAd } from "@/lib/server/data-access";

const UpdateBody = z.object({
  title: z.string().min(1).max(200).optional(),
  subtitle: z.string().max(300).optional(),
  href: z.string().max(500).optional().refine(
    (value) => value === undefined || value === "#" || /^https?:\/\//i.test(value),
    "Invalid advertisement URL.",
  ),
  cta: z.string().max(50).optional(),
  accent: z.string().max(200).optional(),
  active: z.boolean().optional(),
  placement: z.enum(["leaderboard", "inline", "reader"]).optional(),
});

export const PATCH = withHandler(async (req: NextRequest, ctx) => {
  await requireAdmin();
  const { adId } = await ctx.params;
  const ad = await getAdById(adId);
  if (!ad) throw new ApiError(404, "Ad not found.");
  const raw = await req.json().catch(() => null);
  const parsed = UpdateBody.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "Invalid ad data.");
  const d = parsed.data;
  const updated = await updateAd(adId, {
    ...(d.title !== undefined ? { title: sanitizeString(d.title) } : {}),
    ...(d.subtitle !== undefined ? { subtitle: sanitizeString(d.subtitle) } : {}),
    ...(d.href !== undefined ? { href: d.href } : {}),
    ...(d.cta !== undefined ? { cta: sanitizeString(d.cta) } : {}),
    ...(d.accent !== undefined ? { accent: d.accent } : {}),
    ...(d.active !== undefined ? { active: d.active } : {}),
    ...(d.placement !== undefined ? { placement: d.placement } : {}),
  });
  if (!updated) throw new ApiError(404, "Ad not found.");
  return jsonResponse(updated);
});

export const DELETE = withHandler(async (_req: NextRequest, ctx) => {
  await requireAdmin();
  const { adId } = await ctx.params;
  const ad = await getAdById(adId);
  if (!ad) throw new ApiError(404, "Ad not found.");
  await deleteAd(adId);
  return new Response(null, { status: 204 });
});
