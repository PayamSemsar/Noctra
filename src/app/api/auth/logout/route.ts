import { NextRequest } from "next/server";
import { clearSession, getCurrentUser, getSessionToken, jsonResponse, withHandler } from "@/lib/server/auth";

export const POST = withHandler(async (req: NextRequest) => {
  const token = await getSessionToken();
  await clearSession(token);
  return new Response(null, { status: 204 });
});

export const GET = withHandler(async () => {
  const user = await getCurrentUser();
  return jsonResponse({ user });
});
