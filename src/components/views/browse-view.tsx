"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  SlidersHorizontal,
  Search as SearchIcon,
  X,
  BookmarkCheck,
  Flame,
} from "lucide-react";
import { MangaCard } from "@/components/site/manga-card";
import { BannerAdCard } from "@/components/site/banner-ad";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useApp, useMangaList } from "@/lib/store"
import { useNav } from "@/lib/nav";
import {
  GENRES,
  BANNER_ADS,
  KIND_LABEL,
} from "@/lib/mock-data";
import type { ContentKind, MangaStatus } from "@/lib/types";

type SortKey = "latest" | "rating" | "views" | "follows" | "az";

const SORTS: { id: SortKey; label: string }[] = [
  { id: "latest", label: "Latest" },
  { id: "rating", label: "Top rated" },
  { id: "views", label: "Most viewed" },
  { id: "follows", label: "Most followed" },
  { id: "az", label: "A → Z" },
];

const KINDS: ContentKind[] = ["manga", "manhwa", "manhua", "comic"];

export function BrowseView() {
  const { navigate } = useNav();
  const bookmarks = useApp((s) => s.bookmarks);
  const MANGA = useMangaList();
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get("q") ?? "";
  const initialGenre = searchParams.get("genre") ?? undefined;
  const initialKind = (searchParams.get("kind") as ContentKind) ?? undefined;

  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState<string | undefined>(initialGenre);
  const [kind, setKind] = useState<ContentKind | undefined>(initialKind);
  const [status, setStatus] = useState<MangaStatus | "all">("all");
  const [sort, setSort] = useState<SortKey>("latest");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  // Keep filters in sync when the URL search params change (e.g. the user
  // clicks a genre chip in the navbar). Uses the "adjust during render"
  // pattern recommended by the React docs instead of setState-in-effect.
  const paramKey = `${initialQuery}|${initialGenre ?? ""}|${initialKind ?? ""}`;
  const [lastKey, setLastKey] = useState(paramKey);
  if (paramKey !== lastKey) {
    setLastKey(paramKey);
    setQuery(initialQuery);
    setGenre(initialGenre);
    setKind(initialKind);
  }

  const filtered = useMemo(() => {
    let list = [...MANGA];
    if (bookmarkedOnly) {
      list = list.filter((m) => bookmarks.includes(m.id));
    }
    if (kind) list = list.filter((m) => m.kind === kind);
    if (genre) list = list.filter((m) => m.genres.includes(genre));
    if (status !== "all") list = list.filter((m) => m.status === status);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.author.toLowerCase().includes(q) ||
          m.altTitles?.some((t) => t.toLowerCase().includes(q)),
      );
    }
    switch (sort) {
      case "rating":
        list.sort((a, b) => b.rating - a.rating);
        break;
      case "views":
        list.sort((a, b) => b.views - a.views);
        break;
      case "follows":
        list.sort((a, b) => b.follows - a.follows);
        break;
      case "az":
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        list.sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        );
    }
    return list;
  }, [MANGA, query, genre, kind, status, sort, bookmarkedOnly, bookmarks]);

  const activeGenre = GENRES.find((g) => g.id === genre);
  const hasFilters =
    !!query || !!genre || !!kind || status !== "all" || bookmarkedOnly;

  const clearFilters = () => {
    setQuery("");
    setGenre(undefined);
    setKind(undefined);
    setStatus("all");
    setBookmarkedOnly(false);
    setSort("latest");
    navigate({ name: "browse" });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {activeGenre
            ? `${activeGenre.name} series`
            : kind
              ? `${KIND_LABEL[kind]} library`
              : "Browse the library"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {filtered.length} title{filtered.length === 1 ? "" : "s"} matching
          your filters
        </p>
      </header>

      {/* Filter bar */}
      <div className="space-y-3 rounded-xl border border-border/70 bg-card/50 p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title or author…"
              className="h-9 pl-9"
              aria-label="Search by title or author"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as MangaStatus | "all")}
            >
              <SelectTrigger className="h-9 w-[130px]" aria-label="Filter by status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="ongoing">Ongoing</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="hiatus">Hiatus</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger className="h-9 w-[140px]" aria-label="Sort by">
                <SlidersHorizontal className="size-3.5" />
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant={bookmarkedOnly ? "default" : "outline"}
              size="sm"
              onClick={() => setBookmarkedOnly((v) => !v)}
              className="h-9"
            >
              <BookmarkCheck className="size-4" />
              Saved
              {bookmarks.length > 0 && (
                <span className="opacity-80">{bookmarks.length}</span>
              )}
            </Button>
          </div>
        </div>

        {/* Kind chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Type
          </span>
          <ToggleGroup
            type="single"
            value={kind ?? ""}
            onValueChange={(v) => setKind((v as ContentKind) || undefined)}
            variant="outline"
            size="sm"
          >
            <ToggleGroupItem value="" aria-label="All types">
              All
            </ToggleGroupItem>
            {KINDS.map((k) => (
              <ToggleGroupItem key={k} value={k} aria-label={KIND_LABEL[k]}>
                {KIND_LABEL[k]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {/* Genre chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Genre
          </span>
          <div className="flex flex-wrap gap-1.5">
            <Badge
              asChild
              variant={!genre ? "default" : "outline"}
              className="px-3 py-1"
            >
              <button type="button" onClick={() => setGenre(undefined)} aria-pressed={!genre}>
                All
              </button>
            </Badge>
            {GENRES.map((g) => (
              <Badge
                key={g.id}
                asChild
                variant={genre === g.id ? "default" : "outline"}
                className="px-3 py-1 transition-colors hover:border-primary/50"
              >
                <button type="button" onClick={() => setGenre(g.id)} aria-pressed={genre === g.id}>
                  {g.name}
                </button>
              </Badge>
            ))}
          </div>
        </div>

        {hasFilters && (
          <div className="flex items-center justify-between border-t border-border/70 pt-3">
            <span className="text-xs text-muted-foreground">
              Showing {filtered.length} result{filtered.length === 1 ? "" : "s"}
            </span>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="size-3.5" />
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {/* Inline ad */}
      <BannerAdCard ad={BANNER_ADS[1 % BANNER_ADS.length]} />

      {/* Results */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filtered.map((m) => (
            <MangaCard key={m.id} manga={m} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-20 text-center">
          <div className="inline-flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <SearchIcon className="size-5" />
          </div>
          <div>
            <h3 className="font-semibold">No series found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting your filters or search for a different title.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={clearFilters}>
            Reset filters
          </Button>
        </div>
      )}

      {/* Bottom ad */}
      <BannerAdCard ad={BANNER_ADS[2]} />

      {/* Popular suggestions when few results */}
      {filtered.length <= 6 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <Flame className="size-4 text-primary" />
            You might also like
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[...MANGA]
              .sort((a, b) => b.views - a.views)
              .slice(0, 4)
              .map((m) => (
                <MangaCard key={m.id} manga={m} variant="row" />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
