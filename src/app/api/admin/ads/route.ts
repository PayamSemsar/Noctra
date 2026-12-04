import { NextRequest } from "next/server";
import { z } from "zod";
import { ApiError, jsonResponse, requireAdmin, sanitizeString, withHandler } from "@/lib/server/auth";
import { createAd, listAllAds } from "@/lib/server/data-access";

export const GET = withHandler(async () => {
  await requireAdmin();
  return jsonResponse(await listAllAds());
});

const CreateBody = z.object({
  title: z.string().min(1).max(200),
  subtitle: z.string().max(300).default(""),
  href: z.string().max(500).default("#").refine(
    (value) => value === "#" || /^https?:\/\//i.test(value),
    "Invalid advertisement URL.",
  ),
  cta: z.string().max(50).default("Learn more"),
  accent: z.string().max(200).default("from-rose-600/30 via-rose-500/10 to-transparent"),
  active: z.boolean().default(true),
  placement: z.enum(["leaderboard", "inline", "reader"]).default("inline"),
});

export const POST = withHandler(async (req: NextRequest) => {
  await requireAdmin();
  const raw = await req.json().catch(() => null);
  const parsed = CreateBody.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "Invalid ad data.");
  const d = parsed.data;
  const ad = await createAd({
    title: sanitizeString(d.title),
    subtitle: sanitizeString(d.subtitle),
    href: d.href,
    cta: sanitizeString(d.cta),
    accent: d.accent,
    active: d.active,
    placement: d.placement,
  });
  return jsonResponse(ad, { status: 201 });
});
