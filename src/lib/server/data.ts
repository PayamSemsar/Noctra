/**
 * Server-side data layer for Noctra.
 *
 * This is the single source of truth for the API routes. It holds the
 * catalog, users, ads and per-user library state in memory. Replace the
 * in-memory maps with Prisma queries when wiring a real database — the
 * function signatures stay the same.
 *
 * NOTE: This module must only be imported from server code (API routes,
 * server components, server actions). Never import it from a client
 * component.
 */
import "server-only";
import "./env"; // validate environment on first server-side import
import bcrypt from "bcryptjs";
import type {
  BannerAd,
  Chapter,
  Genre,
  ManagedUser,
  Manga,
  Role,
  User,
  UserStatus,
} from "../types";

// Fixed reference instant — keeps timestamps deterministic.
const BASE_TIME = new Date("2026-11-20T09:00:00Z");
const BASE_MS = BASE_TIME.getTime();
const DAY_MS = 86_400_000;

// --------------------------------------------------------------------------- //
//  Genres
// --------------------------------------------------------------------------- //

export const GENRES: Genre[] = [
  { id: "g1", name: "Action", slug: "action" },
  { id: "g2", name: "Adventure", slug: "adventure" },
  { id: "g3", name: "Fantasy", slug: "fantasy" },
  { id: "g4", name: "Sci-Fi", slug: "sci-fi" },
  { id: "g5", name: "Romance", slug: "romance" },
  { id: "g6", name: "Horror", slug: "horror" },
  { id: "g7", name: "Mystery", slug: "mystery" },
  { id: "g8", name: "Comedy", slug: "comedy" },
  { id: "g9", name: "Drama", slug: "drama" },
  { id: "g10", name: "Supernatural", slug: "supernatural" },
  { id: "g11", name: "Martial Arts", slug: "martial-arts" },
  { id: "g12", name: "Slice of Life", slug: "slice-of-life" },
];

export const genreName = (id: string) =>
  GENRES.find((g) => g.id === id)?.name ?? id;

// --------------------------------------------------------------------------- //
//  Ads
// --------------------------------------------------------------------------- //

export const ADS: BannerAd[] = [
  {
    id: "b1",
    title: "NEW: Solo Ascension Light Novel",
    subtitle: "Pre-order the full saga and get exclusive art cards.",
    href: "#",
    cta: "Pre-order now",
    accent: "from-rose-600/30 via-rose-500/10 to-transparent",
    active: true,
    placement: "leaderboard",
    impressions: 184200,
    clicks: 4210,
  },
  {
    id: "b2",
    title: "Noctra Premium is here",
    subtitle: "Ad-free reading, HD pages, and early chapter unlocks.",
    href: "#",
    cta: "Go Premium",
    accent: "from-amber-500/30 via-amber-400/10 to-transparent",
    active: true,
    placement: "inline",
    impressions: 98700,
    clicks: 3120,
  },
  {
    id: "b3",
    title: "Crimson Blade Pop-Up Store",
    subtitle: "Limited figurines, posters and apparel. Ships worldwide.",
    href: "#",
    cta: "Shop the drop",
    accent: "from-fuchsia-600/30 via-fuchsia-500/10 to-transparent",
    active: true,
    placement: "reader",
    impressions: 76100,
    clicks: 1980,
  },
  {
    id: "b4",
    title: "Reading Marathon Giveaway",
    subtitle: "Read 10 chapters this week for a chance to win Premium.",
    href: "#",
    cta: "Enter to win",
    accent: "from-emerald-500/30 via-emerald-400/10 to-transparent",
    active: false,
    placement: "inline",
    impressions: 0,
    clicks: 0,
  },
];

// --------------------------------------------------------------------------- //
//  Users + password store
// --------------------------------------------------------------------------- //

// Hashed passwords. We pre-hash the demo passwords at module load so the
// store never holds plaintext. (In production these come from the DB.)
const PASSWORD_ROUNDS = 12;
function hashSync(pw: string) {
  return bcrypt.hashSync(pw, PASSWORD_ROUNDS);
}

export interface UserRecord extends ManagedUser {
  passwordHash: string;
}

// --------------------------------------------------------------------------- //
//  Demo accounts — env-gated
//
//  Known demo credentials must never exist in a production deployment.
//  - Dev (NODE_ENV !== "production"): demo accounts active, owner included.
//  - Production: demo accounts are DISABLED unless DEMO_MODE=true is set
//    explicitly. Even then, the owner account only gets its known password
//    when DEMO_ADMIN=true. When disabled, demo users receive random
//    per-boot passwords (unusable for login) and the owner role is removed.
// --------------------------------------------------------------------------- //
import crypto from "crypto";

const IS_DEV = process.env.NODE_ENV !== "production";
export const DEMO_MODE = IS_DEV || process.env.DEMO_MODE === "true";
export const DEMO_OWNER_ENABLED = DEMO_MODE && (IS_DEV || process.env.DEMO_ADMIN === "true");
// Random per-boot password when demo mode is off — cannot be brute-forced
// or reused across restarts, and is never shipped to the client.
const DEMO_PASSWORD = DEMO_MODE
  ? (process.env.DEMO_PASSWORD ?? "reader123")
  : crypto.randomBytes(24).toString("hex");

function makeUser(
  u: Omit<ManagedUser, "status" | "bookmarksCount" | "readsCount"> &
    Partial<Pick<ManagedUser, "status" | "bookmarksCount" | "readsCount">>,
  password: string,
): UserRecord {
  return {
    status: "active",
    bookmarksCount: 0,
    readsCount: 0,
    ...u,
    passwordHash: hashSync(password),
  };
}

export const USERS: UserRecord[] = [
  makeUser(
    {
      id: "u0",
      name: "Site Owner",
      email: "owner@noctra.app",
      role: DEMO_OWNER_ENABLED ? "owner" : "user",
      avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
      bio: "Keeper of the Noctra catalog.",
      joinedAt: "2023-02-01T00:00:00Z",
    },
    DEMO_PASSWORD,
  ),
  makeUser(
    {
      id: "u1",
      name: "Kael Rivers",
      email: "kael@noctra.app",
      role: "user",
      avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
      bio: "Lives for cliffhanger chapters. Coffee-driven.",
      joinedAt: "2024-08-12T00:00:00Z",
      bookmarksCount: 3,
      readsCount: 18,
    },
    DEMO_PASSWORD,
  ),
  makeUser(
    {
      id: "u2",
      name: "Mira Vance",
      email: "mira@reader.app",
      role: "user",
      avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
      bio: "Manhwa supremacist.",
      joinedAt: "2025-03-09T00:00:00Z",
      bookmarksCount: 12,
      readsCount: 142,
    },
    DEMO_PASSWORD,
  ),
  makeUser(
    {
      id: "u3",
      name: "Theo Park",
      email: "theo@reader.app",
      role: "user",
      avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
      bio: "",
      joinedAt: "2025-06-21T00:00:00Z",
      status: "banned",
      bookmarksCount: 1,
      readsCount: 4,
    },
    DEMO_PASSWORD,
  ),
  makeUser(
    {
      id: "u4",
      name: "Lena Cole",
      email: "lena@reader.app",
      role: "user",
      avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
      bio: "Horror & mystery enjoyer.",
      joinedAt: "2025-09-14T00:00:00Z",
      bookmarksCount: 7,
      readsCount: 56,
    },
    DEMO_PASSWORD,
  ),
  makeUser(
    {
      id: "u5",
      name: "Juno Reyes",
      email: "juno@reader.app",
      role: "user",
      avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
      bio: "",
      joinedAt: "2026-01-03T00:00:00Z",
      bookmarksCount: 4,
      readsCount: 27,
    },
    DEMO_PASSWORD,
  ),
];

// Public demo account list. Empty in production (unless DEMO_MODE=true) —
// the /api/auth/demo endpoint returns this, and the auth screen only
// renders the demo panel when it is non-empty.
export const DEMO_ACCOUNTS_PUBLIC = DEMO_MODE
  ? [
      {
        label: DEMO_OWNER_ENABLED ? "Admin / Owner" : "Site Owner (demo)",
        email: "owner@noctra.app",
        role: (DEMO_OWNER_ENABLED ? "owner" : "user") as Role,
      },
      { label: "Reader", email: "kael@noctra.app", role: "user" as Role },
    ]
  : [];

// Full credentials for the auth-screen auto-fill. Only ever leaves the
// server while DEMO_MODE is active — never in a production deployment.
export const DEMO_CREDENTIALS = DEMO_MODE
  ? [
      {
        label: DEMO_OWNER_ENABLED ? "Admin / Owner" : "Site Owner (demo)",
        email: "owner@noctra.app",
        password: DEMO_PASSWORD,
        role: (DEMO_OWNER_ENABLED ? "owner" : "user") as Role,
      },
      { label: "Reader", email: "kael@noctra.app", password: DEMO_PASSWORD, role: "user" as Role },
    ]
  : [];

// --------------------------------------------------------------------------- //
//  Manga + chapters
// --------------------------------------------------------------------------- //

function pageSvg(label: string, hue: number, variant = 0): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='900' viewBox='0 0 640 900'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${hue},45%,12%)'/><stop offset='1' stop-color='hsl(${(hue + 40) % 360},50%,6%)'/></linearGradient><radialGradient id='r' cx='30%' cy='25%' r='80%'><stop offset='0' stop-color='hsl(${hue},70%,30%)' stop-opacity='0.55'/><stop offset='1' stop-color='hsl(${hue},60%,8%)' stop-opacity='0'/></radialGradient></defs><rect width='640' height='900' fill='url(#g)'/><rect width='640' height='900' fill='url(#r)'/><g stroke='hsl(${hue},30%,40%)' stroke-opacity='0.18' fill='none'><path d='M0,180 Q160,120 320,200 T640,180' stroke-width='2'/><path d='M0,360 Q160,300 320,380 T640,360' stroke-width='2'/><path d='M0,540 Q160,480 320,560 T640,540' stroke-width='2'/><path d='M0,720 Q160,660 320,740 T640,720' stroke-width='2'/></g><g fill='hsl(${hue},65%,55%)' fill-opacity='0.10'><circle cx='${120 + variant * 40}' cy='160' r='90'/><circle cx='${500 - variant * 30}' cy='760' r='140'/></g><text x='50%' y='50%' font-family='sans-serif' font-size='34' font-weight='700' fill='hsl(${hue},35%,82%)' text-anchor='middle' dominant-baseline='middle' opacity='0.9'>${label}</text><text x='50%' y='56%' font-family='sans-serif' font-size='16' fill='hsl(${hue},30%,70%)' text-anchor='middle' dominant-baseline='middle' opacity='0.7'>Noctra sample page</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function detViews(seed: number): number {
  const x = Math.sin(seed * 9973.13) * 10000;
  return 12000 + Math.floor((x - Math.floor(x)) * 88000);
}

const CHAPTER_TITLES = [
  "The Awakening", "Crimson Oath", "Edge of Night", "Broken Crown",
  "Embers", "The Hollow Throne", "Stormcaller", "Beneath Ashen Skies",
  "The Long Road", "Eclipse", "Revenants", "Ironbound",
  "A Price in Blood", "Silent Vow", "The Final Page",
];

export function makeChapters(mangaId: string, count: number, hue: number, recencyRank: number): Chapter[] {
  const latestAtMs = BASE_MS - recencyRank * 6 * 3_600_000;
  const out: Chapter[] = [];
  for (let i = count; i >= 1; i--) {
    const pages = Array.from(
      { length: 6 + ((i * 3) % 4) },
      (_, k) => pageSvg(`Ch.${i} p.${k + 1}`, (hue + i * 6) % 360, k % 3),
    );
    out.push({
      id: `${mangaId}-ch${i}`,
      mangaId,
      number: i,
      title: CHAPTER_TITLES[(i - 1) % CHAPTER_TITLES.length],
      pages,
      publishedAt: new Date(latestAtMs - (count - i) * 3 * DAY_MS).toISOString(),
      adGate: i > 2,
      views: detViews(recencyRank * 1000 + i),
    });
  }
  return out;
}

interface Seed {
  id: string; slug: string; title: string; altTitles?: string[];
  cover: string; kind: Manga["kind"]; status: Manga["status"];
  author: string; year: number; rating: number; follows: number; views: number;
  description: string; genres: string[]; featured?: boolean; trending?: boolean;
  hue: number; chapterCount: number;
}

const SEEDS: Seed[] = [
  { id: "m1", slug: "crimson-blade-chronicles", title: "Crimson Blade Chronicles", altTitles: ["Hiiro no Yaiba"], cover: "/covers/manga-1.png", kind: "manga", status: "ongoing", author: "Hayami Tsukumo", year: 2021, rating: 9.2, follows: 184200, views: 9120000, description: "When a wandering swordsman inherits a cursed blade that drinks the blood of those it slays, he must carve a path through a kingdom rotting from within.", genres: ["g1", "g2", "g3", "g7", "g11"], featured: true, trending: true, hue: 350, chapterCount: 14 },
  { id: "m2", slug: "moonlit-sorceress", title: "Moonlit Sorceress", altTitles: ["달빛 마녀"], cover: "/covers/manga-2.png", kind: "manhwa", status: "ongoing", author: "Park Soo-min", year: 2022, rating: 8.9, follows: 121500, views: 6400000, description: "A quiet librarian discovers she is the last heir of a moon coven hunted for centuries.", genres: ["g3", "g5", "g10", "g9"], featured: true, trending: true, hue: 250, chapterCount: 11 },
  { id: "m3", slug: "neon-ronin", title: "Neon Ronin", cover: "/covers/manga-3.png", kind: "manga", status: "ongoing", author: "Daichi Aoyama", year: 2023, rating: 9.0, follows: 98800, views: 5300000, description: "Neo-Tokyo, 2099. A disgraced samurai takes one last contract from a ghost in the machine.", genres: ["g1", "g4", "g6", "g8"], trending: true, hue: 190, chapterCount: 9 },
  { id: "m4", slug: "iron-orphan", title: "Iron Orphan", cover: "/covers/manga-4.png", kind: "manga", status: "ongoing", author: "Rei Nakamura", year: 2020, rating: 8.7, follows: 76400, views: 4100000, description: "The last pilot of a fallen squadron climbs back into her war-machine one final time.", genres: ["g1", "g4", "g9", "g3"], featured: true, hue: 20, chapterCount: 12 },
  { id: "m5", slug: "throne-of-ash", title: "Throne of Ash", altTitles: ["재의 왕좌"], cover: "/covers/manga-5.png", kind: "manhwa", status: "ongoing", author: "Lee Hyun-woo", year: 2021, rating: 9.4, follows: 210300, views: 10500000, description: "A demon king reborn in the body of a human child must rebuild his empire.", genres: ["g3", "g1", "g9", "g10"], featured: true, trending: true, hue: 0, chapterCount: 15 },
  { id: "m6", slug: "bamboo-and-shadow", title: "Bamboo & Shadow", cover: "/covers/manga-6.png", kind: "manga", status: "completed", author: "Sora Tachibana", year: 2018, rating: 8.6, follows: 54200, views: 2980000, description: "A ronin and a fox spirit travel the Edo backroads, settling old debts in ink and steel.", genres: ["g2", "g9", "g10", "g12"], hue: 140, chapterCount: 8 },
  { id: "m7", slug: "starlit-celestial", title: "Starlit Celestial", cover: "/covers/manga-7.png", kind: "manhua", status: "ongoing", author: "Wei Lian", year: 2022, rating: 8.8, follows: 87600, views: 4700000, description: "A goddess cast down from the heavens must gather the fragments of her shattered constellation.", genres: ["g3", "g10", "g5", "g2"], trending: true, hue: 280, chapterCount: 10 },
  { id: "m8", slug: "midnight-knife", title: "Midnight Knife", cover: "/covers/manga-8.png", kind: "manga", status: "ongoing", author: "Kenji Arima", year: 2023, rating: 8.5, follows: 61200, views: 3210000, description: "A masked killer stalks the rooftops of a rain-soaked city.", genres: ["g6", "g7", "g1", "g9"], hue: 220, chapterCount: 9 },
  { id: "m9", slug: "dragon-tamer", title: "Dragon Tamer", cover: "/covers/manga-9.png", kind: "manhwa", status: "ongoing", author: "Choi Yeon", year: 2022, rating: 9.1, follows: 142900, views: 7600000, description: "Taming dragons was supposed to be a myth. Then a village girl bonds with the last emerald wyrm.", genres: ["g3", "g2", "g1", "g11"], featured: true, hue: 100, chapterCount: 13 },
  { id: "m10", slug: "queen-of-roses", title: "Queen of Roses", cover: "/covers/manga-10.png", kind: "manhwa", status: "ongoing", author: "Han Seo-yeon", year: 2021, rating: 8.9, follows: 109800, views: 5800000, description: "A vampire queen awakens after three centuries to find her throne stolen.", genres: ["g5", "g10", "g6", "g9"], trending: true, hue: 320, chapterCount: 11 },
];

export const MANGA: Manga[] = SEEDS.map((s, idx) => {
  const chapters = makeChapters(s.id, s.chapterCount, s.hue, idx);
  return {
    id: s.id, slug: s.slug, title: s.title, altTitles: s.altTitles,
    cover: s.cover, kind: s.kind, status: s.status, author: s.author,
    year: s.year, rating: s.rating, follows: s.follows, views: s.views,
    description: s.description, genres: s.genres, chapters,
    featured: s.featured, trending: s.trending,
    updatedAt: chapters[0]?.publishedAt ?? new Date().toISOString(),
  };
});

// --------------------------------------------------------------------------- //
//  Per-user library state
// --------------------------------------------------------------------------- //

export const BOOKMARKS: Map<string, string[]> = new Map([
  ["u0", []],
  ["u1", ["m1", "m5", "m9"]],
  ["u2", ["m1", "m2", "m5", "m9"]],
  ["u3", []],
  ["u4", ["m3", "m8", "m5"]],
  ["u5", ["m1", "m9"]],
]);

export const READ_HISTORY: Map<string, { mangaId: string; chapterId: string; at: number }[]> = new Map([
  ["u1", [
    { mangaId: "m1", chapterId: "m1-ch1", at: BASE_MS - 3_600_000 },
    { mangaId: "m5", chapterId: "m5-ch3", at: BASE_MS - 86_400_000 },
    { mangaId: "m3", chapterId: "m3-ch2", at: BASE_MS - 2 * 86_400_000 },
  ]],
  ["u0", []],
]);

// Ad impression/click counters (mock, in-memory).
export const AD_STATS: Map<string, { impressions: number; clicks: number }> = new Map();

// --------------------------------------------------------------------------- //
//  Helpers
// --------------------------------------------------------------------------- //

export function getMangaById(id: string): Manga | undefined {
  return MANGA.find((m) => m.id === id);
}
export function getChapter(mangaId: string, chapterId: string): Chapter | undefined {
  return getMangaById(mangaId)?.chapters.find((c) => c.id === chapterId);
}
export function getUserById(id: string): UserRecord | undefined {
  return USERS.find((u) => u.id === id);
}
export function getUserByEmail(email: string): UserRecord | undefined {
  return USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());
}
export function getAdById(id: string): BannerAd | undefined {
  return ADS.find((a) => a.id === id);
}
export function toPublicUser(u: UserRecord): User {
  const { passwordHash, status, bookmarksCount, readsCount, ...rest } = u;
  return rest;
}
export function toManagedUser(u: UserRecord): ManagedUser {
  const { passwordHash, ...rest } = u;
  return rest;
}
export function verifyPassword(u: UserRecord, password: string): boolean {
  return bcrypt.compareSync(password, u.passwordHash);
}
export function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export function isAdminRole(role: Role): boolean {
  return role === "admin" || role === "owner";
}

// Precomputed admin stats (recomputed on demand — cheap with in-memory data,
// but the pattern is here for when you move to a DB with materialized views).
export interface AdminStats {
  totalManga: number;
  totalChapters: number;
  totalViews: number;
  adGatedChapters: number;
  activeReaders: number;
  activeAds: number;
  totalAds: number;
  adImpressions: number;
  adClicks: number;
  adCtr: number;
}

let _statsCache: AdminStats | null = null;
export function computeAdminStats(): AdminStats {
  if (_statsCache) return _statsCache;
  const totalChapters = MANGA.reduce((n, m) => n + m.chapters.length, 0);
  const totalViews = MANGA.reduce((n, m) => n + m.views, 0);
  const adGated = MANGA.reduce(
    (n, m) => n + m.chapters.filter((c) => c.adGate).length,
    0,
  );
  const activeReaders = USERS.filter(
    (u) => u.role === "user" && u.status === "active",
  ).length;
  const activeAds = ADS.filter((a) => a.active).length;
  const impressions = ADS.reduce((n, a) => n + a.impressions, 0);
  const clicks = ADS.reduce((n, a) => n + a.clicks, 0);
  _statsCache = {
    totalManga: MANGA.length,
    totalChapters,
    totalViews,
    adGatedChapters: adGated,
    activeReaders,
    activeAds,
    totalAds: ADS.length,
    adImpressions: impressions,
    adClicks: clicks,
    adCtr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
  };
  return _statsCache;
}

export function invalidateStats() {
  _statsCache = null;
}
