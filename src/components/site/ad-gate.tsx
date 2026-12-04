"use client";

import { useEffect, useState } from "react";
import {
  Shield,
  Lock,
  Play,
  Megaphone,
  X,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { BannerAd } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AdGateProps {
  chapterNumber: number;
  chapterTitle: string;
  sponsor: BannerAd;
  onUnlock: () => void;
  onCancel: () => void;
}

const AD_DURATION = 6; // seconds

/**
 * Full-screen ad gate. Shown before any ad-gated chapter.
 * The viewer must wait for the countdown (or interact with the sponsor
 * link) before the chapter is unlocked. This simulates a reward-ad flow
 * without embedding a real ad network — the backend owner can later
 * replace this with their real ad provider (e.g. AdSense, AdMob, a
 * custom rewarded video endpoint).
 */
export function AdGate({
  chapterNumber,
  chapterTitle,
  sponsor,
  onUnlock,
  onCancel,
}: AdGateProps) {
  const [started, setStarted] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  // Derived: the chapter is unlocked once the countdown completes.
  const unlocked = started && elapsed >= AD_DURATION;

  // Countdown ticker — only fires once per second while counting.
  useEffect(() => {
    if (!started || unlocked) return;
    const t = setTimeout(() => setElapsed((e) => e + 1), 1000);
    return () => clearTimeout(t);
  }, [started, unlocked, elapsed]);

  // Fire the unlock callback shortly after the gate clears, so the user
  // sees the "Unlocked" confirmation before the reader mounts.
  useEffect(() => {
    if (!unlocked) return;
    const t = setTimeout(onUnlock, 700);
    return () => clearTimeout(t);
  }, [unlocked, onUnlock]);

  const remaining = Math.max(0, AD_DURATION - elapsed);
  const pct = Math.min(100, (elapsed / AD_DURATION) * 100);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/70 bg-amber-500/5 px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <Shield className="size-4" />
            Ad-supported chapter
          </div>
          <button
            onClick={onCancel}
            aria-label="Cancel and go back"
            className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-5 p-6 sm:p-8">
          <div className="space-y-1 text-center">
            <h2 className="text-xl font-bold">
              Chapter {chapterNumber}: {chapterTitle}
            </h2>
            <p className="text-sm text-muted-foreground">
              {started
                ? unlocked
                  ? "Chapter unlocked — loading your pages now."
                  : "Hang tight, your chapter unlocks in a moment."
                : "This chapter is unlocked after a short sponsor message."}
            </p>
          </div>

          {/* Sponsor card */}
          <a
            href={sponsor.href}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={cn(
              "group relative block overflow-hidden rounded-xl border border-border/70 p-5 transition-colors hover:border-primary/50",
            )}
          >
            <span
              className={cn(
                "pointer-events-none absolute inset-0 bg-gradient-to-r",
                sponsor.accent,
              )}
              aria-hidden="true"
            />
            <span className="relative flex items-center gap-4">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/20">
                <Megaphone className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold">{sponsor.title}</span>
                  <span className="rounded bg-foreground/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                    Sponsor
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                  {sponsor.subtitle}
                </span>
              </span>
              <span className="hidden items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition-transform group-hover:scale-[1.02] sm:inline-flex">
                {sponsor.cta}
                <ExternalLink className="size-3.5" />
              </span>
            </span>
          </a>

          {/* CTA / progress */}
          {!started ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
              <Button size="lg" className="glow-crimson" onClick={() => setStarted(true)}>
                <Play className="size-4 fill-current" />
                Watch & unlock chapter
              </Button>
              <Button variant="ghost" onClick={onCancel}>
                Go back
              </Button>
            </div>
          ) : unlocked ? (
            <div className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500/10 py-3 text-emerald-300">
              <CheckCircle2 className="size-5" />
              <span className="font-semibold">Unlocked</span>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Lock className="size-3" />
                  Unlocking chapter…
                </span>
                <span className="tabular-nums">{remaining}s</span>
              </div>
              <Progress value={pct} className="h-2" />
              <p className="pt-1 text-center text-xs text-muted-foreground">
                Thanks for supporting the uploader — this keeps the chapter free
                for everyone.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
