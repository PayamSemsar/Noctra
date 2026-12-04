import { jsonResponse, requireAdmin, withHandler } from "@/lib/server/auth";
import { listUsers } from "@/lib/server/data-access";

export const GET = withHandler(async () => {
  await requireAdmin();
  return jsonResponse(await listUsers());
});
