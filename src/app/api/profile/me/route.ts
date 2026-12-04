import { NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { ApiError, getCurrentUser, jsonResponse, requireUser, sanitizeString, withHandler } from "@/lib/server/auth";
import { getUserById, updateUser } from "@/lib/server/data-access";
import { clearSession, getSessionToken, revokeAllSessions } from "@/lib/server/sessions";

export const GET = withHandler(async () => {
  const user = await requireUser();
  return jsonResponse(user);
});

const UpdateBody = z.object({
  name: z.string().min(1).max(80).optional(),
  email: z.string().email().max(200).optional(),
  bio: z.string().max(500).optional(),
  avatar: z.string().max(500).optional().refine(
    (value) => !value || value.startsWith("/") || /^https?:\/\//i.test(value),
    "Invalid avatar URL.",
  ),
  password: z.string().min(8).max(200).optional(),
});

export const PATCH = withHandler(async (req: NextRequest) => {
  const me = await requireUser();
  const rec = await getUserById(me.id);
  if (!rec) throw new ApiError(404, "User not found.");
  const raw = await req.json().catch(() => null);
  const parsed = UpdateBody.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "Invalid profile data.");
  const d = parsed.data;

  const patch: Parameters<typeof updateUser>[1] = {};
  if (d.email && d.email.toLowerCase() !== rec.email.toLowerCase()) patch.email = d.email.toLowerCase();
  if (d.name !== undefined) patch.name = sanitizeString(d.name);
  if (d.bio !== undefined) patch.bio = sanitizeString(d.bio);
  if (d.avatar !== undefined) patch.avatar = sanitizeString(d.avatar);
  if (d.password) patch.passwordHash = bcrypt.hashSync(d.password, 12);
  let updated;
  try {
    updated = await updateUser(me.id, patch);
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      throw new ApiError(409, "That email is already in use.");
    }
    throw e;
  }
  if (!updated) throw new ApiError(404, "User not found.");
  if (d.password) {
    await revokeAllSessions(me.id);
    const token = await getSessionToken();
    await clearSession(token);
  }
  const { passwordHash, status, bookmarksCount, readsCount, ...publicUser } = updated;
  return jsonResponse(publicUser);
});
