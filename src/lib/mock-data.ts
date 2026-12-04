import type {
  BannerAd,
  Chapter,
  Genre,
  ManagedUser,
  Manga,
  User,
} from "./types";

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

export const BANNER_ADS: BannerAd[] = [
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

// Demo credentials surfaced on the auth screen so you can test the flows.
export const DEMO_ACCOUNTS = [
  {
    label: "Admin / Owner",
    email: "owner@noctra.app",
    password: "owner123",
    role: "owner" as const,
  },
  {
    label: "Reader",
    email: "kael@noctra.app",
    password: "reader123",
    role: "user" as const,
  },
];

export const CURRENT_USER: User = {
  id: "u1",
  name: "Kael Rivers",
  email: "kael@noctra.app",
  role: "user",
  avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  bio: "Lives for cliffhanger chapters. Coffee-driven.",
  joinedAt: "2024-08-12T00:00:00Z",
};

export const OWNER_USER: User = {
  id: "u0",
  name: "Site Owner",
  email: "owner@noctra.app",
  role: "owner",
  avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  bio: "Keeper of the Noctra catalog.",
  joinedAt: "2023-02-01T00:00:00Z",
};

export const MANAGED_USERS: ManagedUser[] = [
  {
    ...OWNER_USER,
    role: "admin",
    status: "active",
    bookmarksCount: 0,
    readsCount: 0,
  },
  { ...CURRENT_USER, status: "active", bookmarksCount: 3, readsCount: 18 },
  {
    id: "u2",
    name: "Mira Vance",
    email: "mira@reader.app",
    role: "user",
    avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
    bio: "Manhwa supremacist.",
    joinedAt: "2025-03-09T00:00:00Z",
    status: "active",
    bookmarksCount: 12,
    readsCount: 142,
  },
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
  {
    id: "u4",
    name: "Lena Cole",
    email: "lena@reader.app",
    role: "user",
    avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
    bio: "Horror & mystery enjoyer.",
    joinedAt: "2025-09-14T00:00:00Z",
    status: "active",
    bookmarksCount: 7,
    readsCount: 56,
  },
  {
    id: "u5",
    name: "Juno Reyes",
    email: "juno@reader.app",
    role: "user",
    avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
    bio: "",
    joinedAt: "2026-01-03T00:00:00Z",
    status: "active",
    bookmarksCount: 4,
    readsCount: 27,
  },
];

// ---- Reader pages ---------------------------------------------------------
// For a frontend-only demo we render chapter pages as inline SVG data URIs.
// Swap these out for real image URLs returned by the backend.

function pageSvg(label: string, hue: number, variant = 0): string {
  const svg = `
<svg xmlns='http://www.w3.org/2000/svg' width='640' height='900' viewBox='0 0 640 900'>
  <defs>
    <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
      <stop offset='0' stop-color='hsl(${hue},45%,12%)'/>
      <stop offset='1' stop-color='hsl(${(hue + 40) % 360},50%,6%)'/>
    </linearGradient>
    <radialGradient id='r' cx='30%' cy='25%' r='80%'>
      <stop offset='0' stop-color='hsl(${hue},70%,30%)' stop-opacity='0.55'/>
      <stop offset='1' stop-color='hsl(${hue},60%,8%)' stop-opacity='0'/>
    </radialGradient>
  </defs>
  <rect width='640' height='900' fill='url(#g)'/>
  <rect width='640' height='900' fill='url(#r)'/>
  <g stroke='hsl(${hue},30%,40%)' stroke-opacity='0.18' fill='none'>
    <path d='M0,180 Q160,120 320,200 T640,180' stroke-width='2'/>
    <path d='M0,360 Q160,300 320,380 T640,360' stroke-width='2'/>
    <path d='M0,540 Q160,480 320,560 T640,540' stroke-width='2'/>
    <path d='M0,720 Q160,660 320,740 T640,720' stroke-width='2'/>
  </g>
  <g fill='hsl(${hue},65%,55%)' fill-opacity='0.10'>
    <circle cx='${120 + variant * 40}' cy='160' r='90'/>
    <circle cx='${500 - variant * 30}' cy='760' r='140'/>
  </g>
  <text x='50%' y='50%' font-family='Geist, sans-serif' font-size='34' font-weight='700'
    fill='hsl(${hue},35%,82%)' text-anchor='middle' dominant-baseline='middle' opacity='0.9'>${label}</text>
  <text x='50%' y='56%' font-family='Geist, sans-serif' font-size='16'
    fill='hsl(${hue},30%,70%)' text-anchor='middle' dominant-baseline='middle' opacity='0.7'>Noctra · sample page</text>
</svg>`.trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Fixed reference instant so all mock timestamps are deterministic between
// the server render and the client hydration (avoids hydration mismatches).
const BASE_TIME = new Date("2026-11-20T09:00:00Z").getTime();
const DAY = 86_400_000;

// Deterministic pseudo-random for chapter view counts (no Math.random()).
function detViews(seed: number): number {
  const x = Math.sin(seed * 9973.13) * 10000;
  return 12000 + Math.floor((x - Math.floor(x)) * 88000);
}

function makeChapters(
  mangaId: string,
  count: number,
  hue: number,
  recencyRank: number,
): Chapter[] {
  // Latest chapter publishedAt: deterministic, manga at index 0 is the most
  // recent so "Latest updates" has a stable, sensible order.
  const latestAt = BASE_TIME - recencyRank * 6 * 3600_000;
  const out: Chapter[] = [];
  for (let i = count; i >= 1; i--) {
    const pages = Array.from(
      { length: 6 + ((i * 3) % 4) },
      (_, k) => pageSvg(`Ch.${i} · p.${k + 1}`, hue + i * 6, k % 3),
    );
    out.push({
      id: `${mangaId}-ch${i}`,
      mangaId,
      number: i,
      title: chapterTitle(i),
      pages,
      publishedAt: new Date(latestAt - (count - i) * 3 * DAY).toISOString(),
      // The first 2 chapters of every series are free (no ad gate),
      // every later chapter is ad-gated.
      adGate: i > 2,
      views: detViews(recencyRank * 1000 + i),
    });
  }
  return out;
}

function chapterTitle(n: number): string {
  const titles = [
    "The Awakening",
    "Crimson Oath",
    "Edge of Night",
    "Broken Crown",
    "Embers",
    "The Hollow Throne",
    "Stormcaller",
    "Beneath Ashen Skies",
    "The Long Road",
    "Eclipse",
    "Revenants",
    "Ironbound",
    "A Price in Blood",
    "Silent Vow",
    "The Final Page",
  ];
  return titles[(n - 1) % titles.length];
}

interface Seed {
  id: string;
  slug: string;
  title: string;
  altTitles?: string[];
  cover: string;
  kind: Manga["kind"];
  status: Manga["status"];
  author: string;
  year: number;
  rating: number;
  follows: number;
  views: number;
  description: string;
  genres: string[];
  featured?: boolean;
  trending?: boolean;
  hue: number;
  chapterCount: number;
}

const SEEDS: Seed[] = [
  {
    id: "m1",
    slug: "crimson-blade-chronicles",
    title: "Crimson Blade Chronicles",
    altTitles: ["Hiiro no Yaiba", "붉은 칼날"],
    cover: "/covers/manga-1.png",
    kind: "manga",
    status: "ongoing",
    author: "Hayami Tsukumo",
    year: 2021,
    rating: 9.2,
    follows: 184200,
    views: 9120000,
    description:
      "When a wandering swordsman inherits a cursed blade that drinks the blood of those it slays, he must carve a path through a kingdom rotting from within. Every swing pulls him closer to the demon sealed inside the steel.",
    genres: ["g1", "g2", "g3", "g7", "g11"],
    featured: true,
    trending: true,
    hue: 350,
    chapterCount: 14,
  },
  {
    id: "m2",
    slug: "moonlit-sorceress",
    title: "Moonlit Sorceress",
    altTitles: ["달빛 마녀"],
    cover: "/covers/manga-2.png",
    kind: "manhwa",
    status: "ongoing",
    author: "Park Soo-min",
    year: 2022,
    rating: 8.9,
    follows: 121500,
    views: 6400000,
    description:
      "A quiet librarian discovers she is the last heir of a moon coven hunted for centuries. As her powers awaken, so do the things sleeping beneath the city.",
    genres: ["g3", "g5", "g10", "g9"],
    featured: true,
    trending: true,
    hue: 250,
    chapterCount: 11,
  },
  {
    id: "m3",
    slug: "neon-ronin",
    title: "Neon Ronin",
    cover: "/covers/manga-3.png",
    kind: "manga",
    status: "ongoing",
    author: "Daichi Aoyama",
    year: 2023,
    rating: 9.0,
    follows: 98800,
    views: 5300000,
    description:
      "Neo-Tokyo, 2099. A disgraced samurai takes one last contract from a ghost in the machine and finds himself hunted by every megacorp in the sprawl.",
    genres: ["g1", "g4", "g6", "g8"],
    trending: true,
    hue: 190,
    chapterCount: 9,
  },
  {
    id: "m4",
    slug: "iron-orphan",
    title: "Iron Orphan",
    cover: "/covers/manga-4.png",
    kind: "manga",
    status: "ongoing",
    author: "Rei Nakamura",
    year: 2020,
    rating: 8.7,
    follows: 76400,
    views: 4100000,
    description:
      "The last pilot of a fallen squadron climbs back into her war-machine one final time, carrying the names of everyone she couldn't save.",
    genres: ["g1", "g4", "g9", "g3"],
    featured: true,
    hue: 20,
    chapterCount: 12,
  },
  {
    id: "m5",
    slug: "throne-of-ash",
    title: "Throne of Ash",
    altTitles: ["재의 왕좌"],
    cover: "/covers/manga-5.png",
    kind: "manhwa",
    status: "ongoing",
    author: "Lee Hyun-woo",
    year: 2021,
    rating: 9.4,
    follows: 210300,
    views: 10500000,
    description:
      "A demon king reborn in the body of a human child must rebuild his empire without losing the one thing he never had in his first life: a heart.",
    genres: ["g3", "g1", "g9", "g10"],
    featured: true,
    trending: true,
    hue: 0,
    chapterCount: 15,
  },
  {
    id: "m6",
    slug: "bamboo-and-shadow",
    title: "Bamboo & Shadow",
    cover: "/covers/manga-6.png",
    kind: "manga",
    status: "completed",
    author: "Sora Tachibana",
    year: 2018,
    rating: 8.6,
    follows: 54200,
    views: 2980000,
    description:
      "A ronin and a fox spirit travel the Edo backroads, settling old debts in ink and steel. A slow, painterly tale of restraint and consequence.",
    genres: ["g2", "g9", "g10", "g12"],
    hue: 140,
    chapterCount: 8,
  },
  {
    id: "m7",
    slug: "starlit-celestial",
    title: "Starlit Celestial",
    cover: "/covers/manga-7.png",
    kind: "manhua",
    status: "ongoing",
    author: "Wei Lian",
    year: 2022,
    rating: 8.8,
    follows: 87600,
    views: 4700000,
    description:
      "A goddess cast down from the heavens must gather the fragments of her shattered constellation before the void between stars consumes her world.",
    genres: ["g3", "g10", "g5", "g2"],
    trending: true,
    hue: 280,
    chapterCount: 10,
  },
  {
    id: "m8",
    slug: "midnight-knife",
    title: "Midnight Knife",
    cover: "/covers/manga-8.png",
    kind: "manga",
    status: "ongoing",
    author: "Kenji Arima",
    year: 2023,
    rating: 8.5,
    follows: 61200,
    views: 3210000,
    description:
      "A masked killer stalks the rooftops of a rain-soaked city. Only a tired detective and an unlikely witness stand between them and their final target.",
    genres: ["g6", "g7", "g1", "g9"],
    hue: 220,
    chapterCount: 9,
  },
  {
    id: "m9",
    slug: "dragon-tamer",
    title: "Dragon Tamer",
    cover: "/covers/manga-9.png",
    kind: "manhwa",
    status: "ongoing",
    author: "Choi Yeon",
    year: 2022,
    rating: 9.1,
    follows: 142900,
    views: 7600000,
    description:
      "Taming dragons was supposed to be a myth. Then a village girl bonds with the last emerald wyrm and the empire comes to take it back.",
    genres: ["g3", "g2", "g1", "g11"],
    featured: true,
    hue: 100,
    chapterCount: 13,
  },
  {
    id: "m10",
    slug: "queen-of-roses",
    title: "Queen of Roses",
    cover: "/covers/manga-10.png",
    kind: "manhwa",
    status: "ongoing",
    author: "Han Seo-yeon",
    year: 2021,
    rating: 8.9,
    follows: 109800,
    views: 5800000,
    description:
      "A vampire queen awakens after three centuries to find her throne stolen, her court scattered, and a single rose bush the only thing keeping her alive.",
    genres: ["g5", "g10", "g6", "g9"],
    trending: true,
    hue: 320,
    chapterCount: 11,
  },
];

export const MANGA: Manga[] = SEEDS.map((s, idx) => {
  const chapters = makeChapters(s.id, s.chapterCount, s.hue, idx);
  return {
    id: s.id,
    slug: s.slug,
    title: s.title,
    altTitles: s.altTitles,
    cover: s.cover,
    kind: s.kind,
    status: s.status,
    author: s.author,
    year: s.year,
    rating: s.rating,
    follows: s.follows,
    views: s.views,
    description: s.description,
    genres: s.genres,
    chapters,
    featured: s.featured,
    trending: s.trending,
    updatedAt: chapters[0]?.publishedAt ?? new Date().toISOString(),
  };
});

export const getManga = (id: string) => MANGA.find((m) => m.id === id);

export const getChapter = (mangaId: string, chapterId: string) =>
  getManga(mangaId)?.chapters.find((c) => c.id === chapterId);

// ---- Helpers exposed to the UI -------------------------------------------

export function formatViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return `${n}`;
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const day = 86400000;
  const days = Math.floor(diff / day);
  if (days <= 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

export const KIND_LABEL: Record<Manga["kind"], string> = {
  manga: "Manga",
  manhwa: "Manhwa",
  manhua: "Manhua",
  comic: "Comic",
};

export const STATUS_LABEL: Record<Manga["status"], string> = {
  ongoing: "Ongoing",
  completed: "Completed",
  hiatus: "Hiatus",
};
