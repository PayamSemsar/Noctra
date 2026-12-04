/**
 * Data access layer for Noctra.
 *
 * This module is the single bridge between the API routes and the
 * underlying data store. In production with MySQL, it uses Prisma.
 * In development without a database, it falls back to the in-memory
 * data layer so the app remains functional.
 *
 * All other server modules import from here — never directly from
 * prisma or the in-memory store.
 */
import "server-only";
import { db } from "@/lib/db";
import { prismaAvailable } from "./db-check";
import * as mem from "./data";
import { toPublicUser, toManagedUser, slugify, type UserRecord } from "./data";
import type { BannerAd, Chapter, Genre, ManagedUser, Manga, User } from "../types";

// ----------------------------------------------------------------------- //
//  Helpers — convert Prisma records to API shapes
// ----------------------------------------------------------------------- //

function mangaFromPrisma(m: any): Manga {
  return {
    id: m.id,
    slug: m.slug,
    title: m.title,
    altTitles: m.altTitles ? JSON.parse(m.altTitles) : undefined,
    cover: m.cover,
    banner: m.banner ?? undefined,
    kind: m.kind,
    status: m.status,
    author: m.author,
    artist: m.artist ?? undefined,
    year: m.year,
    rating: m.rating,
    follows: m.follows,
    views: m.views,
    description: m.description,
    genres: m.genres?.map((mg: any) => mg.genreId) ?? [],
    chapters: m.chapters?.map(chapterFromPrisma) ?? [],
    featured: m.featured,
    trending: m.trending,
    updatedAt: m.updatedAt.toISOString(),
  };
}

function chapterFromPrisma(c: any): Chapter {
  return {
    id: c.id,
    mangaId: c.mangaId,
    number: c.number,
    title: c.title,
    pages: c.pages?.map((p: any) => p.storageKey) ?? [],
    publishedAt: c.publishedAt.toISOString(),
    adGate: c.adGate,
    views: c.views,
  };
}

// ----------------------------------------------------------------------- //
//  Manga
// ----------------------------------------------------------------------- //

export async function listManga(opts: {
  q?: string;
  kind?: string;
  genre?: string;
  status?: string;
  featured?: boolean;
  trending?: boolean;
  sort?: string;
  limit?: number;
  cursor?: string;
}): Promise<{ items: Manga[]; nextCursor: string | null; total: number }> {
  if (await prismaAvailable()) {
    const where: any = {};
    if (opts.q) {
      where.OR = [
        { title: { contains: opts.q } },
        { author: { contains: opts.q } },
      ];
    }
    if (opts.kind) where.kind = opts.kind as "manga" | "manhwa" | "manhua" | "comic";
    if (opts.status) where.status = opts.status;
    if (opts.featured !== undefined) where.featured = opts.featured;
    if (opts.trending !== undefined) where.trending = opts.trending;
    if (opts.genre) where.genres = { some: { genreId: opts.genre } };

    const orderBy: any =
      opts.sort === "rating" ? { rating: "desc" } :
      opts.sort === "views" ? { views: "desc" } :
      opts.sort === "follows" ? { follows: "desc" } :
      opts.sort === "az" ? { title: "asc" } :
      { updatedAt: "desc" };

    const limit = Math.min(opts.limit ?? 50, 100);
    const items = await db.manga.findMany({
      where,
      orderBy,
      take: limit + 1,
      cursor: opts.cursor ? { id: opts.cursor } : undefined,
      skip: opts.cursor ? 1 : 0,
      include: { genres: true, chapters: { orderBy: { number: "asc" } } },
    });
    const hasNext = items.length > limit;
    const page = hasNext ? items.slice(0, limit) : items;
    const total = await db.manga.count({ where });
    return {
      items: page.map(mangaFromPrisma),
      nextCursor: hasNext && page.length > 0 ? page[page.length - 1].id : null,
      total,
    };
  }

  // In-memory fallback
  let items = [...mem.MANGA];
  if (opts.q) {
    const ql = opts.q.toLowerCase();
    items = items.filter((m) =>
      m.title.toLowerCase().includes(ql) ||
      m.author.toLowerCase().includes(ql) ||
      (m.altTitles && m.altTitles.some((t) => t.toLowerCase().includes(ql))),
    );
  }
  if (opts.kind) {
    const kind = opts.kind;
    items = items.filter((m) => m.kind === kind);
  }
  if (opts.genre) {
    const genre = opts.genre;
    items = items.filter((m) => m.genres.includes(genre));
  }
  if (opts.status) {
    const status = opts.status;
    items = items.filter((m) => m.status === status);
  }
  if (opts.featured !== undefined) items = items.filter((m) => m.featured === opts.featured);
  if (opts.trending !== undefined) items = items.filter((m) => m.trending === opts.trending);

  const sort = opts.sort || "latest";
  if (sort === "rating") items.sort((a, b) => b.rating - a.rating);
  else if (sort === "views") items.sort((a, b) => b.views - a.views);
  else if (sort === "follows") items.sort((a, b) => b.follows - a.follows);
  else if (sort === "az") items.sort((a, b) => a.title.localeCompare(b.title));
  else items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const limit = Math.min(opts.limit ?? 50, 100);
  let startIndex = 0;
  if (opts.cursor) {
    const idx = items.findIndex((m) => m.id === opts.cursor);
    if (idx >= 0) startIndex = idx + 1;
  }
  const page = items.slice(startIndex, startIndex + limit);
  const nextCursor = startIndex + limit < items.length ? page[page.length - 1]?.id ?? null : null;
  return { items: page, nextCursor, total: items.length };
}

export async function getMangaById(id: string): Promise<Manga | null> {
  if (await prismaAvailable()) {
    const m = await db.manga.findUnique({
      where: { id },
      include: { genres: true, chapters: { orderBy: { number: "asc" } } },
    });
    return m ? mangaFromPrisma(m) : null;
  }
  return mem.getMangaById(id) ?? null;
}

export async function createManga(data: {
  title: string;
  altTitles?: string[];
  cover: string;
  kind: string;
  status: string;
  author: string;
  year: number;
  description: string;
  genres: string[];
  featured: boolean;
  trending: boolean;
  adGateFirst: boolean;
  uploadedById?: string;
}): Promise<Manga> {
  if (await prismaAvailable()) {
    const slug = mem.slugify(data.title) + "-" + Date.now().toString(36);
    const m = await db.manga.create({
      data: {
        slug,
        title: data.title,
        altTitles: data.altTitles ? JSON.stringify(data.altTitles) : null,
        cover: data.cover || "/covers/manga-1.png",
        kind: data.kind as any,
        status: data.status as any,
        author: data.author,
        year: data.year,
        description: data.description,
        featured: data.featured,
        trending: data.trending,
        uploadedById: data.uploadedById,
        genres: { create: data.genres.map((gid) => ({ genreId: gid })) },
        chapters: {
          create: [{
            number: 1,
            title: "Chapter 1",
            adGate: data.adGateFirst,
          }],
        },
      },
      include: { genres: true, chapters: true },
    });
    return mangaFromPrisma(m);
  }
  // In-memory fallback
  const id = `mu-${Date.now()}`;
  const chapters = mem.makeChapters(id, 1, 350, mem.MANGA.length);
  if (chapters[0] && !data.adGateFirst) chapters[0].adGate = false;
  const manga: Manga = {
    id, slug: mem.slugify(data.title), title: data.title, altTitles: data.altTitles,
    cover: data.cover || "/covers/manga-1.png", kind: data.kind as any, status: data.status as any,
    author: data.author, year: data.year, rating: 0, follows: 0, views: 0,
    description: data.description, genres: data.genres, chapters,
    featured: data.featured, trending: data.trending, updatedAt: new Date().toISOString(),
  };
  mem.MANGA.unshift(manga);
  return manga;
}

export async function deleteManga(id: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.manga.delete({ where: { id } });
    return;
  }
  const idx = mem.MANGA.findIndex((m) => m.id === id);
  if (idx >= 0) mem.MANGA.splice(idx, 1);
}

// ----------------------------------------------------------------------- //
//  Chapters
// ----------------------------------------------------------------------- //

export async function getChapterWithManga(mangaId: string, chapterId: string) {
  if (await prismaAvailable()) {
    const chapter = await db.chapter.findFirst({
      where: { id: chapterId, mangaId },
      include: {
        manga: { include: { genres: true } },
        pages: { orderBy: { pageNumber: "asc" } },
      },
    });
    if (!chapter) return null;
    return {
      chapter: {
        ...chapterFromPrisma(chapter),
        pageCount: chapter.pages.length,
        pages: chapter.pages.map((p) => ({ storageKey: p.storageKey, format: p.format })),
      } as any,
      manga: chapter.manga ? mangaFromPrisma(chapter.manga) : undefined,
    };
  }
  const ch = mem.getChapter(mangaId, chapterId);
  if (!ch) return null;
  const manga = mem.getMangaById(mangaId);
  return { chapter: ch as any, manga: manga ?? undefined };
}

export async function addChapter(mangaId: string, number: number, title: string, adGate: boolean, uploadedById?: string): Promise<Chapter> {
  if (await prismaAvailable()) {
    const ch = await db.chapter.create({
      data: { mangaId, number, title, adGate, uploadedById },
    });
    return chapterFromPrisma(ch);
  }
  const m = mem.getMangaById(mangaId);
  if (!m) throw new Error("Manga not found");
  const ch: Chapter = {
    id: `${mangaId}-ch${number}-${Date.now()}`,
    mangaId, number, title: title || `Chapter ${number}`,
    pages: [], publishedAt: new Date().toISOString(), adGate, views: 0,
  };
  m.chapters.unshift(ch);
  m.chapters.sort((a, b) => a.number - b.number);
  return ch;
}

export async function deleteChapter(mangaId: string, chapterId: string): Promise<void> {
  if (await prismaAvailable()) {
    const chapter = await db.chapter.findFirst({ where: { id: chapterId, mangaId } });
    if (!chapter) throw new Error("Chapter not found");
    await db.chapter.delete({ where: { id: chapter.id } });
    return;
  }
  const m = mem.getMangaById(mangaId);
  if (!m) return;
  const idx = m.chapters.findIndex((c) => c.id === chapterId);
  if (idx >= 0) m.chapters.splice(idx, 1);
}

export async function incrementChapterViews(chapterId: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.chapter.update({
      where: { id: chapterId },
      data: { views: { increment: 1 } },
    });
    return;
  }
  for (const m of mem.MANGA) {
    const ch = m.chapters.find((c) => c.id === chapterId);
    if (ch) { ch.views++; break; }
  }
}

// ----------------------------------------------------------------------- //
//  Chapter unlocks
// ----------------------------------------------------------------------- //

export async function hasChapterUnlock(userId: string, chapterId: string): Promise<boolean> {
  if (await prismaAvailable()) {
    const count = await db.chapterUnlock.count({
      where: { userId, chapterId },
    });
    return count > 0;
  }
  return MEM_CHAPTER_UNLOCKS.has(`${userId}:${chapterId}`);
}

const MEM_CHAPTER_UNLOCKS = new Set<string>();

export async function createChapterUnlock(userId: string, chapterId: string, adId: string | null): Promise<void> {
  if (await prismaAvailable()) {
    try {
      await db.chapterUnlock.create({ data: { userId, chapterId, adId } });
    } catch (e: any) {
      // Unique constraint violation = already unlocked (idempotent)
      if (e?.code !== "P2002") throw e;
    }
    return;
  }
  MEM_CHAPTER_UNLOCKS.add(`${userId}:${chapterId}`);
}

// ----------------------------------------------------------------------- //
//  Genres
// ----------------------------------------------------------------------- //

export async function listGenres(): Promise<Genre[]> {
  if (await prismaAvailable()) {
    return db.genre.findMany({ orderBy: { name: "asc" } });
  }
  return mem.GENRES;
}

// ----------------------------------------------------------------------- //
//  Ads
// ----------------------------------------------------------------------- //

export async function listActiveAds(): Promise<BannerAd[]> {
  if (await prismaAvailable()) {
    const ads = await db.advertisement.findMany({
      where: { active: true },
      orderBy: { createdAt: "desc" },
    });
    return ads.map(adFromPrisma);
  }
  return mem.ADS.filter((a) => a.active);
}

export async function listAllAds(): Promise<BannerAd[]> {
  if (await prismaAvailable()) {
    const ads = await db.advertisement.findMany({ orderBy: { createdAt: "desc" } });
    return ads.map(adFromPrisma);
  }
  return mem.ADS;
}

export async function getActiveAd(adId: string): Promise<BannerAd | null> {
  if (await prismaAvailable()) {
    const ad = await db.advertisement.findFirst({ where: { id: adId, active: true } });
    return ad ? adFromPrisma(ad) : null;
  }
  const ad = mem.getAdById(adId);
  return ad && ad.active ? ad : null;
}

export async function getAdById(adId: string): Promise<BannerAd | null> {
  if (await prismaAvailable()) {
    const ad = await db.advertisement.findUnique({ where: { id: adId } });
    return ad ? adFromPrisma(ad) : null;
  }
  return mem.getAdById(adId) ?? null;
}

export async function createAd(data: {
  title: string; subtitle: string; href: string; cta: string;
  accent: string; active: boolean; placement: string;
}): Promise<BannerAd> {
  if (await prismaAvailable()) {
    const ad = await db.advertisement.create({ data: data as any });
    return adFromPrisma(ad);
  }
  const ad: BannerAd = {
    id: `b-${Date.now()}`, ...data, impressions: 0, clicks: 0,
    placement: data.placement as any,
  };
  mem.ADS.unshift(ad);
  return ad;
}

export async function updateAd(adId: string, patch: Partial<{
  title: string; subtitle: string; href: string; cta: string;
  accent: string; active: boolean; placement: string;
}>): Promise<BannerAd | null> {
  if (await prismaAvailable()) {
    const ad = await db.advertisement.update({ where: { id: adId }, data: patch as any });
    return adFromPrisma(ad);
  }
  const ad = mem.getAdById(adId);
  if (!ad) return null;
  Object.assign(ad, patch);
  return ad;
}

export async function deleteAd(adId: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.advertisement.delete({ where: { id: adId } });
    return;
  }
  const idx = mem.ADS.findIndex((a) => a.id === adId);
  if (idx >= 0) mem.ADS.splice(idx, 1);
}

export async function incrementAdClicks(adId: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.advertisement.update({
      where: { id: adId },
      data: { clicks: { increment: 1 } },
    });
    return;
  }
  const ad = mem.getAdById(adId);
  if (ad) ad.clicks++;
}

export async function recordAdImpression(adId: string, userId: string | null, type: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.adImpression.create({
      data: { adId, userId, impressionType: type as any },
    });
    if (type === "view") {
      await db.advertisement.update({
        where: { id: adId },
        data: { impressions: { increment: 1 } },
      });
    }
    return;
  }
  // In-memory: no-op (impressions tracked on the ad object itself)
}

function adFromPrisma(a: any): BannerAd {
  return {
    id: a.id, title: a.title, subtitle: a.subtitle, href: a.href,
    cta: a.cta, accent: a.accent, active: a.active,
    placement: a.placement, impressions: a.impressions, clicks: a.clicks,
  };
}

// ----------------------------------------------------------------------- //
//  Users
// ----------------------------------------------------------------------- //

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  if (await prismaAvailable()) {
    const u = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!u) return null;
    return {
      id: u.id, name: u.name ?? "", email: u.email, role: u.role,
      avatar: u.avatar ?? undefined, bio: u.bio ?? undefined, joinedAt: u.createdAt.toISOString(),
      status: u.status, bookmarksCount: 0, readsCount: 0,
      passwordHash: u.passwordHash,
    } as UserRecord;
  }
  return mem.getUserByEmail(email) ?? null;
}

export async function getUserById(id: string): Promise<UserRecord | null> {
  if (await prismaAvailable()) {
    const u = await db.user.findUnique({ where: { id } });
    if (!u) return null;
    const bookmarksCount = await db.bookmark.count({ where: { userId: id } });
    const readsCount = await db.readingHistory.count({ where: { userId: id } });
    return {
      id: u.id, name: u.name ?? "", email: u.email, role: u.role,
      avatar: u.avatar ?? undefined, bio: u.bio ?? undefined, joinedAt: u.createdAt.toISOString(),
      status: u.status, bookmarksCount, readsCount,
      passwordHash: u.passwordHash,
    } as UserRecord;
  }
  return mem.getUserById(id) ?? null;
}

export async function createUser(data: {
  name: string; email: string; passwordHash: string;
}): Promise<UserRecord> {
  if (await prismaAvailable()) {
    const u = await db.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        passwordHash: data.passwordHash,
        role: "user",
        status: "active",
      },
    });
    return {
      id: u.id, name: u.name ?? "", email: u.email, role: u.role,
      avatar: u.avatar ?? undefined, bio: u.bio ?? undefined, joinedAt: u.createdAt.toISOString(),
      status: u.status, bookmarksCount: 0, readsCount: 0,
      passwordHash: u.passwordHash,
    } as UserRecord;
  }
  // In-memory
  const id = `u-${Date.now()}`;
  const rec: UserRecord = {
    id, name: data.name, email: data.email.toLowerCase(), role: "user",
    avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg", bio: "",
    joinedAt: new Date().toISOString(), status: "active",
    bookmarksCount: 0, readsCount: 0, passwordHash: data.passwordHash,
  };
  mem.USERS.push(rec);
  return rec;
}

export async function updateUser(id: string, patch: Partial<{
  name: string; email: string; bio: string; avatar: string; passwordHash: string;
}>): Promise<UserRecord | null> {
  if (await prismaAvailable()) {
    const u = await db.user.update({ where: { id }, data: patch as any });
    return {
      id: u.id, name: u.name ?? "", email: u.email, role: u.role,
      avatar: u.avatar ?? undefined, bio: u.bio ?? undefined, joinedAt: u.createdAt.toISOString(),
      status: u.status, bookmarksCount: 0, readsCount: 0,
      passwordHash: u.passwordHash,
    } as UserRecord;
  }
  const rec = mem.getUserById(id);
  if (!rec) return null;
  if (patch.name !== undefined) rec.name = patch.name;
  if (patch.email !== undefined) rec.email = patch.email.toLowerCase();
  if (patch.bio !== undefined) rec.bio = patch.bio;
  if (patch.avatar !== undefined) rec.avatar = patch.avatar;
  if (patch.passwordHash) rec.passwordHash = patch.passwordHash;
  return rec;
}

export async function listUsers(): Promise<ManagedUser[]> {
  if (await prismaAvailable()) {
    const users = await db.user.findMany({ orderBy: { createdAt: "desc" } });
    const result: ManagedUser[] = [];
    for (const u of users) {
      const bookmarksCount = await db.bookmark.count({ where: { userId: u.id } });
      const readsCount = await db.readingHistory.count({ where: { userId: u.id } });
      result.push({
        id: u.id, name: u.name ?? "", email: u.email, role: u.role,
        avatar: u.avatar ?? undefined, bio: u.bio ?? undefined, joinedAt: u.createdAt.toISOString(),
        status: u.status, bookmarksCount, readsCount,
      });
    }
    return result;
  }
  return mem.USERS.map(toManagedUser);
}

export async function setUserRole(userId: string, role: string): Promise<ManagedUser | null> {
  if (await prismaAvailable()) {
    const u = await db.user.update({ where: { id: userId }, data: { role: role as any } });
    return { id: u.id, name: u.name ?? "", email: u.email, role: u.role,
      avatar: u.avatar ?? undefined, bio: u.bio ?? undefined, joinedAt: u.createdAt.toISOString(),
      status: u.status, bookmarksCount: 0, readsCount: 0 };
  }
  const rec = mem.getUserById(userId);
  if (!rec) return null;
  rec.role = role as any;
  return toManagedUser(rec);
}

export async function setUserStatus(userId: string, status: string): Promise<ManagedUser | null> {
  if (await prismaAvailable()) {
    const u = await db.user.update({ where: { id: userId }, data: { status: status as any } });
    return { id: u.id, name: u.name ?? "", email: u.email, role: u.role,
      avatar: u.avatar ?? undefined, bio: u.bio ?? undefined, joinedAt: u.createdAt.toISOString(),
      status: u.status, bookmarksCount: 0, readsCount: 0 };
  }
  const rec = mem.getUserById(userId);
  if (!rec) return null;
  rec.status = status as any;
  return toManagedUser(rec);
}

export async function deleteUser(userId: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.user.delete({ where: { id: userId } });
    return;
  }
  const idx = mem.USERS.findIndex((u) => u.id === userId);
  if (idx >= 0) mem.USERS.splice(idx, 1);
}

// ----------------------------------------------------------------------- //
//  Bookmarks
// ----------------------------------------------------------------------- //

export async function getBookmarks(userId: string): Promise<Manga[]> {
  if (await prismaAvailable()) {
    const bms = await db.bookmark.findMany({
      where: { userId },
      include: { manga: { include: { genres: true, chapters: { orderBy: { number: "asc" } } } } },
      orderBy: { createdAt: "desc" },
    });
    return bms.map((b) => mangaFromPrisma(b.manga));
  }
  const ids = mem.BOOKMARKS.get(userId) ?? [];
  return mem.MANGA.filter((m) => ids.includes(m.id));
}

export async function toggleBookmark(userId: string, mangaId: string): Promise<string[]> {
  if (await prismaAvailable()) {
    const existing = await db.bookmark.findUnique({
      where: { userId_mangaId: { userId, mangaId } },
    });
    if (existing) {
      await db.bookmark.delete({ where: { id: existing.id } });
    } else {
      await db.bookmark.create({ data: { userId, mangaId } });
    }
    const all = await db.bookmark.findMany({
      where: { userId }, orderBy: { createdAt: "desc" },
    });
    return all.map((b) => b.mangaId);
  }
  const ids = mem.BOOKMARKS.get(userId) ?? [];
  const idx = ids.indexOf(mangaId);
  if (idx >= 0) ids.splice(idx, 1);
  else ids.unshift(mangaId);
  mem.BOOKMARKS.set(userId, ids);
  return ids;
}

export async function removeBookmark(userId: string, mangaId: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.bookmark.deleteMany({ where: { userId, mangaId } });
    return;
  }
  const ids = mem.BOOKMARKS.get(userId) ?? [];
  const idx = ids.indexOf(mangaId);
  if (idx >= 0) ids.splice(idx, 1);
  mem.BOOKMARKS.set(userId, ids);
}

// ----------------------------------------------------------------------- //
//  Reading history
// ----------------------------------------------------------------------- //

export async function getReadingHistory(userId: string): Promise<{ mangaId: string; chapterId: string; at: number }[]> {
  if (await prismaAvailable()) {
    const hist = await db.readingHistory.findMany({
      where: { userId },
      orderBy: { readAt: "desc" },
      take: 24,
    });
    return hist.map((h) => ({
      mangaId: h.mangaId, chapterId: h.chapterId,
      at: h.readAt.getTime(),
    }));
  }
  return mem.READ_HISTORY.get(userId) ?? [];
}

export async function recordRead(userId: string, mangaId: string, chapterId: string): Promise<void> {
  if (await prismaAvailable()) {
    try {
      await db.readingHistory.upsert({
        where: { userId_chapterId: { userId, chapterId } },
        update: { readAt: new Date(), mangaId },
        create: { userId, mangaId, chapterId },
      });
    } catch {
      // ignore — chapter may not have a FK constraint satisfied
    }
    return;
  }
  const history = mem.READ_HISTORY.get(userId) ?? [];
  const filtered = history.filter((h) => h.chapterId !== chapterId);
  filtered.unshift({ mangaId, chapterId, at: Date.now() });
  mem.READ_HISTORY.set(userId, filtered.slice(0, 24));
}

export async function clearReadingHistory(userId: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.readingHistory.deleteMany({ where: { userId } });
    return;
  }
  mem.READ_HISTORY.set(userId, []);
}

// ----------------------------------------------------------------------- //
//  Admin stats
// ----------------------------------------------------------------------- //

export async function computeAdminStats() {
  if (await prismaAvailable()) {
    const [totalManga, totalChapters, totalViews, adGated, activeReaders, totalAds, activeAds, adAgg] = await Promise.all([
      db.manga.count(),
      db.chapter.count(),
      db.manga.aggregate({ _sum: { views: true } }),
      db.chapter.count({ where: { adGate: true } }),
      db.user.count({ where: { role: "user", status: "active" } }),
      db.advertisement.count(),
      db.advertisement.count({ where: { active: true } }),
      db.advertisement.aggregate({ _sum: { impressions: true, clicks: true } }),
    ]);
    const impressions = adAgg._sum.impressions ?? 0;
    const clicks = adAgg._sum.clicks ?? 0;
    return {
      totalManga, totalChapters, totalViews: totalViews._sum.views ?? 0,
      adGatedChapters: adGated, activeReaders, activeAds, totalAds,
      adImpressions: impressions, adClicks: clicks,
      adCtr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
    };
  }
  return mem.computeAdminStats();
}

// Re-export shared helpers
export { toPublicUser, toManagedUser, slugify };
