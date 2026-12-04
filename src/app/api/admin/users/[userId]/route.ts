import { NextRequest } from "next/server";
import { ApiError, jsonResponse, requireOwner, withHandler } from "@/lib/server/auth";
import { getUserById, deleteUser } from "@/lib/server/data-access";

export const DELETE = withHandler(async (_req: NextRequest, ctx) => {
  const me = await requireOwner();
  const { userId } = await ctx.params;
  if (userId === me.id) throw new ApiError(400, "You cannot delete your own account.");
  const u = await getUserById(userId);
  if (!u) throw new ApiError(404, "User not found.");
  if (u.role === "owner") throw new ApiError(403, "Owner accounts cannot be deleted.");
  await deleteUser(userId);
  return new Response(null, { status: 204 });
});
