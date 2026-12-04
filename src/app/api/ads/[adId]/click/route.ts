import { NextRequest } from "next/server";
import { ApiError, jsonResponse, withHandler } from "@/lib/server/auth";
import { getAdById, incrementAdClicks } from "@/lib/server/data-access";

/** POST /api/ads/[adId]/click — register an ad click (public). */
export const POST = withHandler(async (_req: NextRequest, ctx) => {
  const { adId } = await ctx.params;
  const ad = await getAdById(adId);
  if (!ad) throw new ApiError(404, "Ad not found.");
  await incrementAdClicks(adId);
  return new Response(null, { status: 204 });
});
