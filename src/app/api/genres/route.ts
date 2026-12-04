import { jsonResponse, withHandler } from "@/lib/server/auth";
import { listGenres } from "@/lib/server/data-access";

export const GET = withHandler(async () => {
  return jsonResponse(await listGenres());
});
