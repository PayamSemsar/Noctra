/**
 * Database seed script for Noctra.
 *
 * Run with: `bun run db:seed`
 *
 * Seeds:
 *   - 12 genres
 *   - 10 manga series with chapters and pages
 *   - 4 banner ads
 *   - Demo users (dev only — gated by SEED_DEMO_ACCOUNTS env var)
 *
 * In production, SEED_DEMO_ACCOUNTS must NOT be set. The first owner
 * account is created via the secure provisioning script (see
 * scripts/create-owner.ts).
 */
import { PrismaClient, Role, UserStatus, ContentKind, MangaStatus, AdPlacement } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const isDev = process.env.NODE_ENV !== "production";
  const seedDemo = process.env.SEED_DEMO_ACCOUNTS === "true" || isDev;

  // ---- Genres ----
  const genreData = [
    { name: "Action", slug: "action" },
    { name: "Adventure", slug: "adventure" },
    { name: "Fantasy", slug: "fantasy" },
    { name: "Sci-Fi", slug: "sci-fi" },
    { name: "Romance", slug: "romance" },
    { name: "Horror", slug: "horror" },
    { name: "Mystery", slug: "mystery" },
    { name: "Comedy", slug: "comedy" },
    { name: "Drama", slug: "drama" },
    { name: "Supernatural", slug: "supernatural" },
    { name: "Martial Arts", slug: "martial-arts" },
    { name: "Slice of Life", slug: "slice-of-life" },
  ];
  const genres: Record<string, string> = {};
  for (const g of genreData) {
    const rec = await prisma.genre.upsert({
      where: { slug: g.slug },
      update: { name: g.name },
      create: g,
    });
    genres[g.slug] = rec.id;
  }
  console.log(`Seeded ${Object.keys(genres).length} genres`);

  // ---- Demo users (dev only) ----
  if (seedDemo) {
    const ownerHash = bcrypt.hashSync("owner123", 12);
    const readerHash = bcrypt.hashSync("reader123", 12);

    await prisma.user.upsert({
      where: { email: "owner@noctra.app" },
      update: {},
      create: {
        email: "owner@noctra.app",
        name: "Site Owner",
        bio: "Keeper of the Noctra catalog.",
        avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
        role: Role.owner,
        status: UserStatus.active,
        passwordHash: ownerHash,
      },
    });

    await prisma.user.upsert({
      where: { email: "kael@noctra.app" },
      update: {},
      create: {
        email: "kael@noctra.app",
        name: "Kael Rivers",
        bio: "Lives for cliffhanger chapters. Coffee-driven.",
        avatar: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
        role: Role.user,
        status: UserStatus.active,
        passwordHash: readerHash,
      },
    });
    console.log("Seeded demo users (dev mode)");
  } else {
    console.log("Skipping demo users (production mode)");
  }

  // ---- Manga ----
  const mangaSeeds = [
    { slug: "crimson-blade-chronicles", title: "Crimson Blade Chronicles", altTitles: ["Hiiro no Yaiba"], cover: "/covers/manga-1.png", kind: ContentKind.manga, status: MangaStatus.ongoing, author: "Hayami Tsukumo", year: 2021, rating: 9.2, follows: 184200, views: 9120000, description: "When a wandering swordsman inherits a cursed blade that drinks the blood of those it slays, he must carve a path through a kingdom rotting from within.", genreSlugs: ["action","adventure","fantasy","mystery","martial-arts"], featured: true, trending: true, chapterCount: 14 },
    { slug: "moonlit-sorceress", title: "Moonlit Sorceress", altTitles: ["달빛 마녀"], cover: "/covers/manga-2.png", kind: ContentKind.manhwa, status: MangaStatus.ongoing, author: "Park Soo-min", year: 2022, rating: 8.9, follows: 121500, views: 6400000, description: "A quiet librarian discovers she is the last heir of a moon coven hunted for centuries.", genreSlugs: ["fantasy","romance","supernatural","drama"], featured: true, trending: true, chapterCount: 11 },
    { slug: "neon-ronin", title: "Neon Ronin", cover: "/covers/manga-3.png", kind: ContentKind.manga, status: MangaStatus.ongoing, author: "Daichi Aoyama", year: 2023, rating: 9.0, follows: 98800, views: 5300000, description: "Neo-Tokyo, 2099. A disgraced samurai takes one last contract from a ghost in the machine.", genreSlugs: ["action","sci-fi","horror","comedy"], trending: true, chapterCount: 9 },
    { slug: "iron-orphan", title: "Iron Orphan", cover: "/covers/manga-4.png", kind: ContentKind.manga, status: MangaStatus.ongoing, author: "Rei Nakamura", year: 2020, rating: 8.7, follows: 76400, views: 4100000, description: "The last pilot of a fallen squadron climbs back into her war-machine one final time.", genreSlugs: ["action","sci-fi","drama","fantasy"], featured: true, chapterCount: 12 },
    { slug: "throne-of-ash", title: "Throne of Ash", altTitles: ["재의 왕좌"], cover: "/covers/manga-5.png", kind: ContentKind.manhwa, status: MangaStatus.ongoing, author: "Lee Hyun-woo", year: 2021, rating: 9.4, follows: 210300, views: 10500000, description: "A demon king reborn in the body of a human child must rebuild his empire.", genreSlugs: ["fantasy","action","drama","supernatural"], featured: true, trending: true, chapterCount: 15 },
    { slug: "bamboo-and-shadow", title: "Bamboo & Shadow", cover: "/covers/manga-6.png", kind: ContentKind.manga, status: MangaStatus.completed, author: "Sora Tachibana", year: 2018, rating: 8.6, follows: 54200, views: 2980000, description: "A ronin and a fox spirit travel the Edo backroads, settling old debts in ink and steel.", genreSlugs: ["adventure","drama","supernatural","slice-of-life"], chapterCount: 8 },
    { slug: "starlit-celestial", title: "Starlit Celestial", cover: "/covers/manga-7.png", kind: ContentKind.manhua, status: MangaStatus.ongoing, author: "Wei Lian", year: 2022, rating: 8.8, follows: 87600, views: 4700000, description: "A goddess cast down from the heavens must gather the fragments of her shattered constellation.", genreSlugs: ["fantasy","supernatural","romance","adventure"], trending: true, chapterCount: 10 },
    { slug: "midnight-knife", title: "Midnight Knife", cover: "/covers/manga-8.png", kind: ContentKind.manga, status: MangaStatus.ongoing, author: "Kenji Arima", year: 2023, rating: 8.5, follows: 61200, views: 3210000, description: "A masked killer stalks the rooftops of a rain-soaked city.", genreSlugs: ["horror","mystery","action","drama"], chapterCount: 9 },
    { slug: "dragon-tamer", title: "Dragon Tamer", cover: "/covers/manga-9.png", kind: ContentKind.manhwa, status: MangaStatus.ongoing, author: "Choi Yeon", year: 2022, rating: 9.1, follows: 142900, views: 7600000, description: "Taming dragons was supposed to be a myth. Then a village girl bonds with the last emerald wyrm.", genreSlugs: ["fantasy","adventure","action","martial-arts"], featured: true, chapterCount: 13 },
    { slug: "queen-of-roses", title: "Queen of Roses", cover: "/covers/manga-10.png", kind: ContentKind.manhwa, status: MangaStatus.ongoing, author: "Han Seo-yeon", year: 2021, rating: 8.9, follows: 109800, views: 5800000, description: "A vampire queen awakens after three centuries to find her throne stolen.", genreSlugs: ["romance","supernatural","horror","drama"], trending: true, chapterCount: 11 },
  ];

  const chapterTitles = [
    "The Awakening","Crimson Oath","Edge of Night","Broken Crown","Embers",
    "The Hollow Throne","Stormcaller","Beneath Ashen Skies","The Long Road",
    "Eclipse","Revenants","Ironbound","A Price in Blood","Silent Vow","The Final Page",
  ];

  for (const seed of mangaSeeds) {
    const existing = await prisma.manga.findUnique({ where: { slug: seed.slug } });
    if (existing) continue; // don't overwrite

    const manga = await prisma.manga.create({
      data: {
        slug: seed.slug,
        title: seed.title,
        altTitles: seed.altTitles ? JSON.stringify(seed.altTitles) : null,
        cover: seed.cover,
        kind: seed.kind,
        status: seed.status,
        author: seed.author,
        year: seed.year,
        rating: seed.rating,
        follows: seed.follows,
        views: seed.views,
        description: seed.description,
        featured: seed.featured ?? false,
        trending: seed.trending ?? false,
        genres: {
          create: seed.genreSlugs.map((slug) => ({
            genreId: genres[slug],
          })),
        },
      },
    });

    // Create chapters
    for (let i = 1; i <= seed.chapterCount; i++) {
      await prisma.chapter.create({
        data: {
          mangaId: manga.id,
          number: i,
          title: chapterTitles[(i - 1) % chapterTitles.length],
          adGate: i > 2,
          views: Math.floor(12000 + Math.random() * 88000),
          publishedAt: new Date(Date.now() - (seed.chapterCount - i) * 3 * 86400000),
        },
      });
    }
  }
  console.log(`Seeded ${mangaSeeds.length} manga series`);

  // ---- Ads ----
  const adSeeds = [
    { title: "NEW: Solo Ascension Light Novel", subtitle: "Pre-order the full saga and get exclusive art cards.", href: "#", cta: "Pre-order now", accent: "from-rose-600/30 via-rose-500/10 to-transparent", active: true, placement: AdPlacement.leaderboard, impressions: 184200, clicks: 4210 },
    { title: "Noctra Premium is here", subtitle: "Ad-free reading, HD pages, and early chapter unlocks.", href: "#", cta: "Go Premium", accent: "from-amber-500/30 via-amber-400/10 to-transparent", active: true, placement: AdPlacement.inline, impressions: 98700, clicks: 3120 },
    { title: "Crimson Blade Pop-Up Store", subtitle: "Limited figurines, posters and apparel. Ships worldwide.", href: "#", cta: "Shop the drop", accent: "from-fuchsia-600/30 via-fuchsia-500/10 to-transparent", active: true, placement: AdPlacement.reader, impressions: 76100, clicks: 1980 },
    { title: "Reading Marathon Giveaway", subtitle: "Read 10 chapters this week for a chance to win Premium.", href: "#", cta: "Enter to win", accent: "from-emerald-500/30 via-emerald-400/10 to-transparent", active: false, placement: AdPlacement.inline, impressions: 0, clicks: 0 },
  ];
  for (const ad of adSeeds) {
    const existing = await prisma.advertisement.findFirst({ where: { title: ad.title } });
    if (existing) continue;
    await prisma.advertisement.create({ data: ad });
  }
  console.log(`Seeded ${adSeeds.length} ads`);

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
