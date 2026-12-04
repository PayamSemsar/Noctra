"use client";

import { useState } from "react";
import {
  Star,
  Eye,
  Users,
  Calendar,
  BookOpen,
  Bookmark,
  Play,
  ChevronLeft,
  Lock,
  CheckCircle2,
  ArrowRight,
  Clock,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BannerAdCard } from "@/components/site/banner-ad";
import { MangaCard } from "@/components/site/manga-card";
import { SectionHeader } from "@/components/site/section-header";
import { useApp, useManga, useMangaList } from "@/lib/store"
import { useNav } from "@/lib/nav";
import {
  BANNER_ADS,
  GENRES,
  genreName,
  KIND_LABEL,
  STATUS_LABEL,
  formatViews,
  timeAgo,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

interface DetailViewProps {
  mangaId: string;
}

export function DetailView({ mangaId }: DetailViewProps) {
  const { navigate } = useNav();
  const { back } = useNav();
  const canGoBack = () => typeof window !== "undefined" && window.history.length > 1;
  const isBookmarked = useApp((s) => s.isBookmarked(mangaId));
  const toggleBookmark = useApp((s) => s.toggleBookmark);
  const authUser = useApp((s) => s.authUser);
  const mangaList = useMangaList();

  const manga = useManga(mangaId);
  const [sortAsc, setSortAsc] = useState(false);

  if (!manga) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 px-4 py-24 text-center">
        <h1 className="text-xl font-bold">Series not found</h1>
        <p className="text-sm text-muted-foreground">
          This title may have been removed or is not yet published.
        </p>
        <Button onClick={() => navigate({ name: "browse" })}>
          Browse the library
        </Button>
      </div>
    );
  }

  const chapters = [...manga.chapters].sort((a, b) =>
    sortAsc ? a.number - b.number : b.number - a.number,
  );
  const freeChapters = manga.chapters.filter((c) => !c.adGate);
  const firstChapter = [...manga.chapters].sort((a, b) => a.number - b.number)[0];

  const related = mangaList.filter(
    (m) =>
      m.id !== manga.id &&
      m.genres.some((g) => manga.genres.includes(g)),
  ).slice(0, 6);

  const isOwner = authUser?.role === "owner" || authUser?.role === "admin";

  return (
    <div className="space-y-8">
      {/* Banner backdrop */}
      <div className="relative h-56 overflow-hidden sm:h-72">
        <img
          src={manga.cover}
          alt=""
          className="size-full scale-110 object-cover blur-2xl"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />
        <div className="absolute inset-x-0 top-0">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => (canGoBack() ? back() : navigate({ name: "home" }))}
              className="text-white/80 hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft className="size-4" />
              Back
            </Button>
            <div className="flex gap-1.5">
              {isOwner && (
                <Button
                  variant="outline"
                  size="sm"
                  className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white"
                  onClick={() => navigate({ name: "admin" })}
                >
                  <Shield className="size-4" />
                  Manage
                </Button>
              )}
              <Button
                variant={isBookmarked ? "secondary" : "outline"}
                size="sm"
                className={cn(
                  "border-white/20 bg-white/5 text-white hover:bg-white/10 hover:text-white",
                  isBookmarked && "border-primary bg-primary/20 text-primary",
                )}
                onClick={() => toggleBookmark(manga.id)}
              >
                <Bookmark className={cn("size-4", isBookmarked && "fill-current")} />
                {isBookmarked ? "Saved" : "Save"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="-mt-32 flex flex-col gap-6 sm:flex-row">
          <div className="relative mx-auto w-40 shrink-0 sm:mx-0 sm:w-52">
            <div className="aspect-[2/3] overflow-hidden rounded-xl border border-border shadow-2xl">
              <img
                src={manga.cover}
                alt={`${manga.title} cover`}
                className="size-full object-cover"
              />
            </div>
            {manga.trending && (
              <span className="absolute -left-2 -top-2 rotate-[-8deg] rounded bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground shadow">
                Trending
              </span>
            )}
          </div>

          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary text-primary-foreground">
                {KIND_LABEL[manga.kind]}
              </Badge>
              <Badge variant="secondary">{STATUS_LABEL[manga.status]}</Badge>
              <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                <Calendar className="size-3.5" />
                {manga.year}
              </span>
            </div>

            <div>
              <h1 className="text-balance text-2xl font-black leading-tight sm:text-3xl lg:text-4xl">
                {manga.title}
              </h1>
              {manga.altTitles && manga.altTitles.length > 0 && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Also known as:{" "}
                  {manga.altTitles.map((t, i) => (
                    <span key={t}>
                      <span className="italic">{t}</span>
                      {i < manga.altTitles!.length - 1 && " · "}
                    </span>
                  ))}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>by</span>
              <button className="inline-flex items-center gap-2 font-medium text-foreground hover:text-primary">
                <Avatar className="size-5">
                  <AvatarImage src="" />
                  <AvatarFallback className="bg-primary/15 text-[10px] text-primary">
                    {manga.author
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                {manga.author}
              </button>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat icon={<Star className="size-4 text-amber-400" />} label="Rating" value={manga.rating.toFixed(1)} />
              <Stat icon={<Eye className="size-4" />} label="Views" value={formatViews(manga.views)} />
              <Stat icon={<Users className="size-4" />} label="Follows" value={formatViews(manga.follows)} />
              <Stat icon={<BookOpen className="size-4" />} label="Chapters" value={`${manga.chapters.length}`} />
            </div>

            {/* Genres */}
            <div className="flex flex-wrap gap-1.5">
              {manga.genres.map((gId) => (
                <Badge
                  key={gId}
                  variant="outline"
                  className="cursor-pointer px-3 py-1 transition-colors hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                  onClick={() => navigate({ name: "browse", genre: gId })}
                >
                  {genreName(gId)}
                </Badge>
              ))}
            </div>

            {/* CTA */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                className="glow-crimson"
                onClick={() =>
                  firstChapter &&
                  navigate({
                    name: "reader",
                    mangaId: manga.id,
                    chapterId: firstChapter.id,
                  })
                }
              >
                <Play className="size-4 fill-current" />
                {freeChapters.length > 0 ? "Read first chapter" : "Start reading"}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => toggleBookmark(manga.id)}
              >
                <Bookmark className={cn("size-4", isBookmarked && "fill-current")} />
                {isBookmarked ? "Saved" : "Follow"}
              </Button>
            </div>
          </div>
        </div>

        {/* Banner ad */}
        <BannerAdCard ad={BANNER_ADS[0]} />

        {/* Tabs */}
        <Tabs defaultValue="chapters" className="w-full">
          <TabsList className="h-auto w-full justify-start gap-1 bg-card/50 p-1">
            <TabsTrigger value="chapters" className="gap-1.5">
              <BookOpen className="size-4" />
              Chapters
              <span className="ml-1 rounded bg-muted px-1.5 py-0.5 text-xs">
                {manga.chapters.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="about" className="gap-1.5">
              <BookOpen className="size-4" />
              About
            </TabsTrigger>
          </TabsList>

          {/* Chapters tab */}
          <TabsContent value="chapters" className="mt-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-1 text-emerald-300">
                  <Lock className="size-3" />
                  {freeChapters.length} free chapter
                  {freeChapters.length === 1 ? "" : "s"}
                </span>
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-1 text-amber-300">
                  <Shield className="size-3" />
                  Ad-supported chapters
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSortAsc((v) => !v)}
              >
                {sortAsc ? "Newest first" : "Oldest first"}
              </Button>
            </div>

            <div className="overflow-hidden rounded-xl border border-border/70">
              <ul className="max-h-[34rem] divide-y divide-border/60 overflow-y-auto">
                {chapters.map((c) => {
                  const isRead = false; // could track per-user
                  return (
                    <li key={c.id}>
                      <button
                        onClick={() =>
                          navigate({
                            name: "reader",
                            mangaId: manga.id,
                            chapterId: c.id,
                          })
                        }
                        className="group flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-accent/50 sm:px-4"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground group-hover:bg-primary/15 group-hover:text-primary">
                          {c.number}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium group-hover:text-primary">
                              {c.title}
                            </span>
                            {!c.adGate && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                <Lock className="size-2.5" />
                                Free
                              </span>
                            )}
                            {isRead && (
                              <CheckCircle2 className="size-3.5 text-emerald-400" />
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-0.5">
                              <Clock className="size-3" />
                              {timeAgo(c.publishedAt)}
                            </span>
                            <span className="size-1 rounded-full bg-muted-foreground/60" />
                            <span className="inline-flex items-center gap-0.5">
                              <Eye className="size-3" />
                              {formatViews(c.views)}
                            </span>
                            {c.adGate && (
                              <>
                                <span className="size-1 rounded-full bg-muted-foreground/60" />
                                <span className="inline-flex items-center gap-0.5 text-amber-300/80">
                                  <Shield className="size-3" />
                                  Watch ad to read
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </TabsContent>

          {/* About tab */}
          <TabsContent value="about" className="mt-4 space-y-6">
            <div className="rounded-xl border border-border/70 bg-card/50 p-5 sm:p-6">
              <h2 className="text-lg font-bold">Synopsis</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {manga.description}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-card/50 p-5">
                <h3 className="text-sm font-semibold">Details</h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <Row label="Type" value={KIND_LABEL[manga.kind]} />
                  <Row label="Status" value={STATUS_LABEL[manga.status]} />
                  <Row label="Author" value={manga.author} />
                  <Row label="Released" value={`${manga.year}`} />
                  <Row label="Chapters" value={`${manga.chapters.length}`} />
                  <Row label="Rating" value={`${manga.rating.toFixed(1)} / 10`} />
                </dl>
              </div>
              <div className="rounded-xl border border-border/70 bg-card/50 p-5">
                <h3 className="text-sm font-semibold">Genres</h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {manga.genres.map((gId) => (
                    <Badge
                      key={gId}
                      variant="outline"
                      className="cursor-pointer"
                      onClick={() => navigate({ name: "browse", genre: gId })}
                    >
                      {GENRES.find((g) => g.id === gId)?.name}
                    </Badge>
                  ))}
                </div>
                <Separator className="my-4" />
                <h3 className="text-sm font-semibold">Reading rules</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                    The first {freeChapters.length} chapter
                    {freeChapters.length === 1 ? "" : "s"} are free to read.
                  </li>
                  <li className="flex items-start gap-2">
                    <Shield className="mt-0.5 size-3.5 shrink-0 text-amber-400" />
                    Later chapters are unlocked after a short sponsor message.
                  </li>
                  <li className="flex items-start gap-2">
                    <BookOpen className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    Bookmark this series to get notified of new chapters.
                  </li>
                </ul>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Related */}
        {related.length > 0 && (
          <section className="space-y-4">
            <SectionHeader
              title="You might also like"
              subtitle="Series sharing genres with this title"
            />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {related.map((m) => (
                <MangaCard key={m.id} manga={m} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-border/70 bg-card/50 px-3 py-2.5">
      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
        {icon}
      </span>
      <div className="min-w-0">
        <div className="truncate text-sm font-bold leading-none">{value}</div>
        <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
          {label}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
