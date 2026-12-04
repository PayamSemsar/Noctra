import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, jsonResponse, requireOwner, withHandler } from "@/lib/server/auth";
import { getUserById, setUserRole } from "@/lib/server/data-access";

const Body = z.object({ role: z.enum(["admin", "owner", "user"]) });

export const PATCH = withHandler(async (req: NextRequest, ctx) => {
  await requireOwner();
  const { userId } = await ctx.params;
  const u = await getUserById(userId);
  if (!u) throw new ApiError(404, "User not found.");
  const raw = await req.json().catch(() => null);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "Invalid role.");
  const updated = await setUserRole(userId, parsed.data.role);
  if (!updated) throw new ApiError(404, "User not found.");
  return jsonResponse(updated);
});
