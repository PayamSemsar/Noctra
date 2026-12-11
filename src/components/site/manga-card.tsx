"use client";

import { Star, Bookmark, Eye, Clock, Lock } from "lucide-react";
import type { Manga } from "@/lib/types";
import { useApp } from "@/lib/store"
import { useNav } from "@/lib/nav";
import {
  KIND_LABEL,
  STATUS_LABEL,
  formatViews,
  timeAgo,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

interface MangaCardProps {
  manga: Manga;
  /** "grid" = vertical poster card; "row" = horizontal list row */
  variant?: "grid" | "row";
  rank?: number;
  className?: string;
}

const statusDot: Record<Manga["status"], string> = {
  ongoing: "bg-success",
  completed: "bg-info",
  hiatus: "bg-warning",
};

export function MangaCard({
  manga,
  variant = "grid",
  rank,
  className,
}: MangaCardProps) {
  const { navigate } = useNav();
  const isBookmarked = useApp((s) => s.isBookmarked(manga.id));
  const toggleBookmark = useApp((s) => s.toggleBookmark);

  const latest = manga.chapters[0];
  const freeCount = manga.chapters.filter((c) => !c.adGate).length;

  if (variant === "row") {
    return (
      <div
        className={cn(
          "group flex gap-3 rounded-lg border border-transparent p-2 transition-colors hover:border-border hover:bg-card/60",
          className,
        )}
      >
        {rank !== undefined && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-sm font-bold text-muted-foreground">
            {rank}
          </span>
        )}
        <button
          onClick={() => navigate({ name: "detail", mangaId: manga.id })}
          className="relative aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-md ring-1 ring-border"
          aria-label={`Open ${manga.title}`}
        >
          <img
            src={manga.cover}
            alt={manga.title}
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </button>
        <div className="min-w-0 flex-1">
          <button
            onClick={() => navigate({ name: "detail", mangaId: manga.id })}
            className="block w-full text-left"
          >
            <h3 className="truncate text-sm font-semibold leading-tight group-hover:text-primary">
              {manga.title}
            </h3>
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span>{KIND_LABEL[manga.kind]}</span>
            <span className="size-1 rounded-full bg-muted-foreground/60" />
            <span className="inline-flex items-center gap-0.5">
              <Star className="size-3 text-warning" />
              {manga.rating.toFixed(1)}
            </span>
            <span className="size-1 rounded-full bg-muted-foreground/60" />
            <span className="inline-flex items-center gap-0.5">
              <Eye className="size-3" />
              {formatViews(manga.views)}
            </span>
          </div>
          {latest && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              {!latest.adGate && (
                <span className="inline-flex items-center gap-0.5 rounded bg-success/15 px-1 text-[10px] font-medium text-success">
                  <Lock className="size-2.5" /> Free
                </span>
              )}
              <span>Ch.{latest.number}</span>
              <span className="inline-flex items-center gap-0.5">
                <Clock className="size-3" />
                {timeAgo(latest.publishedAt)}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-border/70 bg-card transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5",
        className,
      )}
    >
      <button
        onClick={() => navigate({ name: "detail", mangaId: manga.id })}
        className="relative block aspect-[2/3] w-full overflow-hidden"
        aria-label={`Open ${manga.title}`}
      >
        <img
          src={manga.cover}
          alt={`${manga.title} cover`}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/30" />
        {/* top badges — max-w reserves the right corner for the status dot;
            flex-wrap keeps chips from colliding on narrow 2-col grids */}
        <span className="absolute left-2 top-2 flex max-w-[calc(100%-6rem)] flex-wrap items-center gap-1.5">
          <span className="rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
            {KIND_LABEL[manga.kind]}
          </span>
          {manga.trending && (
            <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
              Hot
            </span>
          )}
          {freeCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded bg-success/25 px-1.5 py-0.5 text-[10px] font-semibold text-success backdrop-blur-sm">
              <Lock className="size-2.5" />
              {freeCount} free
            </span>
          )}
        </span>
        {/* status dot */}
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
          <span className={cn("size-1.5 rounded-full", statusDot[manga.status])} />
          {STATUS_LABEL[manga.status]}
        </span>

        {/* bottom info — reserved for title + stats only */}
        <span className="absolute inset-x-0 bottom-0 p-3">
          <h3 className="line-clamp-2 text-sm font-bold leading-tight text-white drop-shadow">
            {manga.title}
          </h3>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-white/80">
            <span className="inline-flex items-center gap-0.5">
              <Star className="size-3 text-warning" />
              {manga.rating.toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Eye className="size-3" />
              {formatViews(manga.views)}
            </span>
            {latest && (
              <span className="ml-auto rounded bg-white/15 px-1.5 py-0.5 backdrop-blur-sm">
                Ch.{latest.number}
              </span>
            )}
          </div>
        </span>
      </button>

      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <span className="truncate text-xs text-muted-foreground">
          {latest ? `Updated ${timeAgo(latest.publishedAt)}` : "—"}
        </span>
        <button
          onClick={() => toggleBookmark(manga.id)}
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-md transition-colors",
            isBookmarked
              ? "bg-primary/15 text-primary"
              : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
          aria-label={isBookmarked ? "Remove bookmark" : "Bookmark series"}
          aria-pressed={isBookmarked}
        >
          <Bookmark
            className={cn("size-4", isBookmarked && "fill-current")}
          />
        </button>
      </div>
    </article>
  );
}

export function MangaCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
      <div className="aspect-[2/3] w-full shimmer" />
      <div className="space-y-2 p-3">
        <div className="h-3 w-2/3 rounded shimmer" />
        <div className="h-3 w-1/3 rounded shimmer" />
      </div>
    </div>
  );
}
