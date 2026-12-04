import { getCurrentUser, jsonResponse, withHandler } from "@/lib/server/auth";

export const GET = withHandler(async () => {
  const user = await getCurrentUser();
  if (!user) return jsonResponse({ user: null });
  return jsonResponse({ user });
});
