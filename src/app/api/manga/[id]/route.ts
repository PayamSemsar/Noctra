import { NextRequest } from "next/server";
import { z } from "zod";
import {
  ApiError,
  getCurrentUser,
  jsonResponse,
  requireAdmin,
  sanitizeString,
  withHandler,
} from "@/lib/server/auth";
import { getMangaById, createManga, deleteManga } from "@/lib/server/data-access";

export const GET = withHandler(async (_req: NextRequest, ctx) => {
  const { id } = await ctx.params;
  const m = await getMangaById(id);
  if (!m) throw new ApiError(404, "Series not found.");
  return jsonResponse(m);
});

const CreateBody = z.object({
  title: z.string().min(1).max(200),
  altTitles: z.array(z.string()).optional(),
  cover: z.string().max(500).optional().default("").refine(
    (value) => value === "" || value.startsWith("/") || /^https?:\/\//i.test(value),
    "Invalid cover URL.",
  ),
  kind: z.enum(["manga", "manhwa", "manhua", "comic"]).default("manga"),
  status: z.enum(["ongoing", "completed", "hiatus"]).default("ongoing"),
  author: z.string().min(1).max(200),
  year: z.number().int().min(1900).max(2100).default(new Date().getFullYear()),
  description: z.string().min(1).max(5000),
  genres: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  trending: z.boolean().default(false),
  adGateFirst: z.boolean().default(false),
});

export const POST = withHandler(async (req: NextRequest) => {
  await requireAdmin();
  const raw = await req.json().catch(() => null);
  const parsed = CreateBody.safeParse(raw);
  if (!parsed.success) throw new ApiError(400, "Invalid series data.");
  const d = parsed.data;

  const manga = await createManga({
    title: sanitizeString(d.title),
    altTitles: d.altTitles?.map(sanitizeString),
    cover: d.cover || "/covers/manga-1.png",
    kind: d.kind,
    status: d.status,
    author: sanitizeString(d.author),
    year: d.year,
    description: sanitizeString(d.description),
    genres: d.genres,
    featured: d.featured,
    trending: d.trending,
    adGateFirst: d.adGateFirst,
  });
  return jsonResponse(manga, { status: 201 });
});

export const DELETE = withHandler(async (_req: NextRequest, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const manga = await getMangaById(id);
  if (!manga) throw new ApiError(404, "Series not found.");
  await deleteManga(id);
  return new Response(null, { status: 204 });
});
