"use client";

import { useEffect, useState, useCallback } from "react";
import { Star, Eye, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/lib/store"
import { useNav } from "@/lib/nav";
import type { Manga } from "@/lib/types";
import { KIND_LABEL, formatViews } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

interface HeroCarouselProps {
  items: Manga[];
}

export function HeroCarousel({ items }: HeroCarouselProps) {
  const { navigate } = useNav();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = items.length;
  const go = useCallback(
    (dir: number) => setIndex((i) => (i + dir + count) % count),
    [count],
  );

  useEffect(() => {
    if (paused || count <= 1) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(t);
  }, [paused, count]);

  if (count === 0) return null;

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-border/70"
      aria-roledescription="carousel"
      aria-label="Featured manga"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative aspect-[16/10] sm:aspect-[16/8] lg:aspect-[21/8]">
        {items.map((m, i) => (
          <div
            key={m.id}
            className={cn(
              "absolute inset-0 transition-opacity duration-700",
              i === index ? "opacity-100" : "pointer-events-none opacity-0",
            )}
            aria-hidden={i !== index}
          >
            <img
              src={m.cover}
              alt=""
              className="absolute inset-0 size-full scale-110 object-cover blur-2xl"
              aria-hidden="true"
            />
            <img
              src={m.cover}
              alt={`${m.title} cover`}
              className="absolute inset-0 size-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/30 to-transparent" />

            <div className="relative flex h-full flex-col justify-end gap-4 p-5 sm:p-8 lg:p-12">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-primary text-primary-foreground">
                  {KIND_LABEL[m.kind]}
                </Badge>
                {m.trending && (
                  <Badge variant="secondary" className="bg-amber-500/20 text-amber-300">
                    Trending now
                  </Badge>
                )}
                <span className="inline-flex items-center gap-1 text-sm text-white/80">
                  <Star className="size-3.5 text-amber-400" />
                  {m.rating.toFixed(1)}
                </span>
                <span className="inline-flex items-center gap-1 text-sm text-white/80">
                  <Eye className="size-3.5" />
                  {formatViews(m.views)}
                </span>
              </div>

              <h2 className="max-w-2xl text-balance text-2xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
                {m.title}
              </h2>
              <p className="hidden max-w-xl text-sm text-white/75 sm:line-clamp-2 sm:block">
                {m.description}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  size="lg"
                  onClick={() => navigate({ name: "detail", mangaId: m.id })}
                  className="glow-crimson"
                >
                  <Play className="size-4 fill-current" />
                  Start reading
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                  onClick={() => navigate({ name: "detail", mangaId: m.id })}
                >
                  View series
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => go(-1)}
            className="absolute left-3 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => go(1)}
            className="absolute right-3 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
          >
            <ChevronRight className="size-5" />
          </button>

          <div className="absolute bottom-3 right-4 flex items-center gap-1.5">
            {items.map((m, i) => (
              <button
                key={m.id}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === index ? "w-6 bg-primary" : "w-1.5 bg-white/40 hover:bg-white/70",
                )}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
