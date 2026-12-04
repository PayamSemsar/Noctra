"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Maximize2,
  Minimize2,
  List,
  Shield,
  Lock,
  CheckCircle2,
  Home,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";
import { BannerAdCard } from "@/components/site/banner-ad";
import { AdGate } from "@/components/site/ad-gate";
import { toast } from "sonner";
import { useApp, useManga, useChapter } from "@/lib/store"
import { useNav } from "@/lib/nav";
import {
  BANNER_ADS,
  KIND_LABEL,
  timeAgo,
  formatViews,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

interface ReaderViewProps {
  mangaId: string;
  chapterId: string;
}

type Width = "narrow" | "default" | "wide" | "full";

const WIDTHS: Record<Width, string> = {
  narrow: "max-w-2xl",
  default: "max-w-3xl",
  wide: "max-w-5xl",
  full: "max-w-none",
};

export function ReaderView({ mangaId, chapterId }: ReaderViewProps) {
  const { navigate } = useNav();
  const { back } = useNav();
  const markRead = useApp((s) => s.markRead);
  const fetchChapter = useApp((s) => s.fetchChapter);
  const unlockChapterApi = useApp((s) => s.unlockChapter);

  const manga = useManga(mangaId);
  const chapter = useChapter(mangaId, chapterId);

  const [unlocked, setUnlocked] = useState(!chapter?.adGate);
  const [pageUrls, setPageUrls] = useState<string[]>(chapter?.pages ?? []);
  const [loading, setLoading] = useState(true);
  const [width, setWidth] = useState<Width>("default");
  const [fullscreen, setFullscreen] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [unlockChallenge, setUnlockChallenge] = useState<string | null>(null);

  // Fetch chapter data from the API on mount. The server determines
  // whether the chapter needs an unlock (ad-gate) and returns the
  // protected page URLs only if the user has access.
  useEffect(() => {
    let cancelled = false;
    fetchChapter(mangaId, chapterId).then((data) => {
      if (cancelled || !data) return;
      if (data.needsUnlock) {
        setUnlocked(false);
        setPageUrls([]);
        setUnlockChallenge(data.unlockChallenge ?? null);
      } else {
        setUnlocked(true);
        setPageUrls(data.pages);
      }
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [mangaId, chapterId, fetchChapter]);

  // Scroll to the top whenever the chapter changes.
  useEffect(() => {
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }, [chapterId]);

  // Track reading progress and mark as read once they scroll a bit
  useEffect(() => {
    if (!unlocked) return;
    const onScroll = () => {
      const h = document.documentElement;
      const total = h.scrollHeight - h.clientHeight;
      const pct = total > 0 ? (h.scrollTop / total) * 100 : 0;
      setScrollProgress(pct);
      if (pct > 12 && manga && chapter) {
        markRead(manga.id, chapter.id);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [unlocked, manga, chapter, markRead]);

  // Server-side unlock: called when the AdGate countdown completes.
  // This creates a persistent unlock record on the server.
  const handleUnlock = async () => {
    if (!unlockChallenge) {
      toast.error("Sponsor unlock is unavailable. Please reload the chapter.");
      return;
    }
    const result = await unlockChapterApi(mangaId, chapterId, unlockChallenge, sponsor.id);
    if (result.ok) {
      // Refetch chapter data to get the protected page URLs.
      const data = await fetchChapter(mangaId, chapterId);
      if (data && !data.needsUnlock) {
        setPageUrls(data.pages);
        setUnlocked(true);
      }
    } else {
      // Unlock failed — the gate stays.
      toast.error(result.error || "Failed to unlock chapter.");
    }
  };

  if (!manga || !chapter) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 px-4 py-24 text-center">
        <h1 className="text-xl font-bold">Chapter not found</h1>
        <Button onClick={() => navigate({ name: "detail", mangaId })}>
          Back to series
        </Button>
      </div>
    );
  }

  const sortedChapters = [...manga.chapters].sort((a, b) => a.number - b.number);
  const idx = sortedChapters.findIndex((c) => c.id === chapter.id);
  const prev = idx > 0 ? sortedChapters[idx - 1] : undefined;
  const next = idx < sortedChapters.length - 1 ? sortedChapters[idx + 1] : undefined;

  const goChapter = (id: string) =>
    navigate({ name: "reader", mangaId, chapterId: id });

  const sponsor = BANNER_ADS[(chapter.number - 1) % BANNER_ADS.length];

  // Ad gate state — the onUnlock callback triggers the SERVER-SIDE
  // unlock flow, not just a local state change.
  if (!unlocked && !loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <AdGate
          chapterNumber={chapter.number}
          chapterTitle={chapter.title}
          sponsor={sponsor}
          onUnlock={handleUnlock}
          onCancel={() => back()}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto flex max-w-2xl items-center justify-center py-24">
        <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
      </div>
    );
  }

  return (
    <div className={cn(fullscreen && "fixed inset-0 z-50 overflow-y-auto bg-background")}>
      {/* Progress bar */}
      <div className="fixed inset-x-0 top-0 z-40 h-0.5 bg-border/40">
        <div
          className="h-full bg-primary transition-[width] duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Reader toolbar */}
      <header
        className={cn(
          "sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl",
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2.5 sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Back to series"
            onClick={() =>
              fullscreen ? setFullscreen(false) : navigate({ name: "detail", mangaId })
            }
          >
            <ChevronLeft className="size-5" />
          </Button>

          <button
            onClick={() => navigate({ name: "detail", mangaId })}
            className="min-w-0 flex-1 text-left"
          >
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold sm:text-base">
                {manga.title}
              </span>
              <Badge variant="outline" className="hidden sm:inline-flex">
                {KIND_LABEL[manga.kind]}
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>
                Ch.{chapter.number} · {chapter.title}
              </span>
              <span className="size-1 rounded-full bg-muted-foreground/60" />
              <span>{timeAgo(chapter.publishedAt)}</span>
              <span className="size-1 rounded-full bg-muted-foreground/60 hidden sm:inline-block" />
              <span className="hidden sm:inline-flex items-center gap-0.5">
                {formatViews(chapter.views)} views
              </span>
            </div>
          </button>

          <Sheet open={chaptersOpen} onOpenChange={setChaptersOpen}>
            <Button
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => setChaptersOpen(true)}
            >
              <List className="size-4" />
              Chapters
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden"
              aria-label="Open chapter list"
              onClick={() => setChaptersOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <SheetContent side="right" className="w-80 p-0 sm:max-w-sm">
              <SheetHeader className="border-b px-4 py-3">
                <SheetTitle className="text-left">
                  Chapters · {manga.title}
                </SheetTitle>
              </SheetHeader>
              <ul className="max-h-[80vh] divide-y divide-border/60 overflow-y-auto">
                {sortedChapters.map((c) => (
                  <li key={c.id}>
                    <button
                      onClick={() => {
                        goChapter(c.id);
                        setChaptersOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50",
                        c.id === chapter.id && "bg-primary/10",
                      )}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground">
                        {c.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">
                          {c.title}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {timeAgo(c.publishedAt)}
                        </div>
                      </div>
                      {!c.adGate && (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/40 text-emerald-300"
                        >
                          Free
                        </Badge>
                      )}
                      {c.id === chapter.id && (
                        <CheckCircle2 className="size-4 text-primary" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </SheetContent>
          </Sheet>

          {/* Width control */}
          <ToggleGroup
            type="single"
            value={width}
            onValueChange={(v) => v && setWidth(v as Width)}
            variant="outline"
            className="hidden md:flex"
            size="sm"
          >
            <ToggleGroupItem value="narrow" aria-label="Narrow">
              S
            </ToggleGroupItem>
            <ToggleGroupItem value="default" aria-label="Default">
              M
            </ToggleGroupItem>
            <ToggleGroupItem value="wide" aria-label="Wide">
              L
            </ToggleGroupItem>
            <ToggleGroupItem value="full" aria-label="Full width">
              <Maximize2 className="size-3.5" />
            </ToggleGroupItem>
          </ToggleGroup>

          <Button
            variant="ghost"
            size="icon"
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="hidden sm:inline-flex"
            onClick={() => setFullscreen((v) => !v)}
          >
            {fullscreen ? <Minimize2 className="size-4.5" /> : <Maximize2 className="size-4.5" />}
          </Button>
        </div>

        {/* Prev / Next strip */}
        <div className="border-t border-border/60">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5 sm:px-6">
            <Button
              variant="ghost"
              size="sm"
              disabled={!prev}
              onClick={() => prev && goChapter(prev.id)}
              className="gap-1"
            >
              <ChevronLeft className="size-4" />
              <span className="hidden sm:inline">
                {prev ? `Ch.${prev.number}` : "Previous"}
              </span>
            </Button>
            <span className="text-xs text-muted-foreground">
              Chapter {chapter.number} of {sortedChapters.length}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={!next}
              onClick={() => next && goChapter(next.id)}
              className="gap-1"
            >
              <span className="hidden sm:inline">
                {next ? `Ch.${next.number}` : "Next"}
              </span>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Page strip — top banner ad */}
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <BannerAdCard ad={BANNER_ADS[1]} />
      </div>

      {/* Pages — served from the protected image endpoint with watermarks */}
      <main className={cn("mx-auto px-2 py-4 sm:px-4", WIDTHS[width])}>
        <div className="space-y-1.5">
          {pageUrls.map((src, i) => (
            <img
              key={i}
              src={src}
              alt={`${manga.title} chapter ${chapter.number} page ${i + 1}`}
              className="w-full rounded-sm bg-card shadow-md"
              loading={i < 3 ? "eager" : "lazy"}
              // Prevent the browser from caching personalized watermarked images.
              referrerPolicy="no-referrer"
            />
          ))}
        </div>

        {/* End-of-chapter controls */}
        <div className="mt-8 space-y-6">
          <div className="rounded-xl border border-border/70 bg-card/60 p-5 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="size-3.5" />
              You finished Chapter {chapter.number}
            </div>
            <h3 className="mt-3 text-lg font-bold">What&apos;s next?</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              {next
                ? `Continue with Chapter ${next.number}${
                    next.adGate ? " (watch a short sponsor message to unlock)" : ""
                  }.`
                : "You've reached the latest chapter of this series. Bookmark it to get notified when new chapters drop."}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => navigate({ name: "detail", mangaId })}
              >
                <Home className="size-4" />
                Series page
              </Button>
              {next && (
                <Button onClick={() => goChapter(next.id)} className="glow-crimson">
                  {next.adGate ? (
                    <>
                      <Shield className="size-4" />
                      Watch ad & read Ch.{next.number}
                    </>
                  ) : (
                    <>
                      Read Chapter {next.number}
                      <ChevronRight className="size-4" />
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>

          {/* Bottom banner ad */}
          <BannerAdCard ad={BANNER_ADS[2]} />

          {/* Chapter list (compact) */}
          <div className="overflow-hidden rounded-xl border border-border/70">
            <div className="flex items-center justify-between bg-card/60 px-4 py-2.5">
              <span className="text-sm font-semibold">All chapters</span>
              <span className="text-xs text-muted-foreground">
                {sortedChapters.length} total
              </span>
            </div>
            <ul className="max-h-72 divide-y divide-border/60 overflow-y-auto">
              {sortedChapters.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => goChapter(c.id)}
                    className={cn(
                      "flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent/50",
                      c.id === chapter.id && "bg-primary/10",
                    )}
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded bg-muted text-xs font-bold text-muted-foreground">
                      {c.number}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {c.title}
                    </span>
                    {!c.adGate ? (
                      <Badge
                        variant="outline"
                        className="border-emerald-500/40 text-emerald-300"
                      >
                        <Lock className="size-2.5" />
                        Free
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-300/80">
                        <Shield className="size-2.5" />
                        Ad
                      </Badge>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>

      {/* Floating scroll-to-top */}
      {scrollProgress > 15 && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="fixed bottom-5 right-5 z-30 inline-flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105"
        >
          <ChevronUp className="size-5" />
        </button>
      )}

      {fullscreen && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setFullscreen(false)}
          className="fixed bottom-5 left-5 z-30 gap-1.5"
        >
          <X className="size-4" />
          Exit fullscreen
        </Button>
      )}
    </div>
  );
}
