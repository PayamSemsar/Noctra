import { DEMO_ACCOUNTS_PUBLIC } from "@/lib/server/data";
import { jsonResponse, withHandler } from "@/lib/server/auth";

export const GET = withHandler(async () => {
  // Public demo account labels (no passwords exposed in production mode).
  return jsonResponse(DEMO_ACCOUNTS_PUBLIC);
});
