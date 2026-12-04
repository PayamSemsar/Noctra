import { jsonResponse, withHandler } from "@/lib/server/auth";
import { listActiveAds } from "@/lib/server/data-access";

/** GET /api/ads — active banner ads only (public). */
export const GET = withHandler(async () => {
  return jsonResponse(await listActiveAds());
});
