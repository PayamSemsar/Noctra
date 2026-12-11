"use client";

import { useMemo } from "react";
import {
  Flame,
  Sparkles,
  TrendingUp,
  Clock,
  History,
  Compass,
} from "lucide-react";
import { HeroCarousel } from "@/components/site/hero-carousel";
import { BannerAdCard } from "@/components/site/banner-ad";
import { MangaCard } from "@/components/site/manga-card";
import { SectionHeader } from "@/components/site/section-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useApp, useMangaList } from "@/lib/store"
import { useNav } from "@/lib/nav";
import { BANNER_ADS, GENRES, timeAgo } from "@/lib/mock-data";

export function HomeView() {
  const { navigate } = useNav();
  const recentlyRead = useApp((s) => s.recentlyRead);
  const MANGA = useMangaList();

  const featured = useMemo(() => MANGA.filter((m) => m.featured), [MANGA]);
  const trending = useMemo(
    () =>
      [...MANGA]
        .filter((m) => m.trending)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 6),
    [MANGA],
  );
  const latest = useMemo(
    () =>
      [...MANGA]
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        )
        .slice(0, 12),
    [MANGA],
  );
  const popular = useMemo(
    () => [...MANGA].sort((a, b) => b.views - a.views).slice(0, 5),
    [MANGA],
  );

  const recentItems = recentlyRead
    .map((r) => ({ ...r, manga: MANGA.find((m) => m.id === r.mangaId) }))
    .filter((r) => r.manga);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <HeroCarousel items={featured} />

      {/* Top leaderboard ad */}
      <BannerAdCard ad={BANNER_ADS[0]} />

      {/* Recently read */}
      {recentItems.length > 0 && (
        <section className="space-y-4">
          <SectionHeader
            title="Continue reading"
            subtitle="Pick up where you left off"
            icon={<History className="size-5" />}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {recentItems.slice(0, 4).map(({ manga, chapterId, at }) => (
              <button
                key={chapterId}
                onClick={() =>
                  navigate({
                    name: "reader",
                    mangaId: manga!.id,
                    chapterId,
                  })
                }
                className="group flex gap-3 rounded-xl border border-border/70 bg-card p-3 text-left transition-colors hover:border-primary/40"
              >
                <img
                  src={manga!.cover}
                  alt=""
                  className="aspect-[2/3] w-14 shrink-0 rounded-md object-cover ring-1 ring-border"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold group-hover:text-primary">
                    {manga!.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Chapter{" "}
                    {manga!.chapters.find((c) => c.id === chapterId)?.number}
                  </p>
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    {timeAgo(new Date(at).toISOString())}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Latest updates */}
      <section className="space-y-4">
        <SectionHeader
          title="Latest updates"
          subtitle="Fresh chapters from across the catalog"
          icon={<Clock className="size-5" />}
          actionLabel="Browse all"
          onAction={() => navigate({ name: "browse" })}
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {latest.map((m) => (
            <MangaCard key={m.id} manga={m} />
          ))}
        </div>
      </section>

      {/* Inline banner ad */}
      <BannerAdCard ad={BANNER_ADS[1]} />

      {/* Trending */}
      <section className="space-y-4">
        <SectionHeader
          title="Trending now"
          subtitle="What everyone is reading this week"
          icon={<Flame className="size-5" />}
          actionLabel="See more"
          onAction={() => navigate({ name: "browse" })}
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {trending.map((m) => (
            <MangaCard key={m.id} manga={m} />
          ))}
        </div>
      </section>

      {/* Popular + genres */}
      <section className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <SectionHeader
            title="Most read"
            subtitle="Top series by total views"
            icon={<TrendingUp className="size-5" />}
          />
          <div className="rounded-xl border border-border/70 bg-card/50 p-2">
            <div className="grid gap-1 sm:grid-cols-2">
              {popular.map((m, i) => (
                <MangaCard key={m.id} manga={m} variant="row" rank={i + 1} />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <SectionHeader
            title="Browse by genre"
            subtitle="Find your next obsession"
            icon={<Compass className="size-5" />}
          />
          <div className="rounded-xl border border-border/70 bg-card/50 p-4">
            <div className="flex flex-wrap gap-2">
              {GENRES.map((g) => (
                <Badge
                  key={g.id}
                  asChild
                  variant="outline"
                  className="px-3 py-1.5 text-sm transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                >
                  <button type="button" onClick={() => navigate({ name: "browse", genre: g.id })}>
                    {g.name}
                  </button>
                </Badge>
              ))}
            </div>
            <Button
              variant="secondary"
              className="mt-4 w-full"
              onClick={() => navigate({ name: "browse" })}
            >
              <Sparkles className="size-4" />
              Open the full library
            </Button>
          </div>
        </div>
      </section>

      {/* Closing banner ad */}
      <BannerAdCard ad={BANNER_ADS[2]} />
    </div>
  );
}
