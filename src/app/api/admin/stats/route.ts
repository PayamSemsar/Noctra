import { jsonResponse, requireAdmin, withHandler } from "@/lib/server/auth";
import { computeAdminStats } from "@/lib/server/data-access";

export const GET = withHandler(async () => {
  await requireAdmin();
  const stats = await computeAdminStats();
  return jsonResponse(stats);
}, { requireAdmin: true });
