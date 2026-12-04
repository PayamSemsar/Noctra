import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, jsonResponse, requireOwner, withHandler } from "@/lib/server/auth";
import { getUserById, setUserStatus } from "@/lib/server/data-access";
import { revokeAllSessions } from "@/lib/server/sessions";

const Body = z.object({ status: z.enum(["active", "banned"]) });

export const PATCH = withHandler(async (req: NextRequest, ctx) => {
  await requireOwner();
  const { userId } = await ctx.params;
  const u = await getUserById(userId);
  if (!u) throw new ApiError(404, "User not found.");
  const raw = await req.json().catch(() => null);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "Invalid status.");
  const updated = await setUserStatus(userId, parsed.data.status);
  if (!updated) throw new ApiError(404, "User not found.");
  if (parsed.data.status === "banned") await revokeAllSessions(userId);
  return jsonResponse(updated);
});
