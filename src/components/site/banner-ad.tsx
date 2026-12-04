"use client";

import { ExternalLink, Megaphone, X } from "lucide-react";
import { useState } from "react";
import type { BannerAd } from "@/lib/types";
import { cn } from "@/lib/utils";

interface BannerAdCardProps {
  ad: BannerAd;
  /** compact = slim leaderboard; default = full hero-style banner */
  variant?: "leaderboard" | "inline";
  className?: string;
}

/**
 * A sponsor / promotional banner that renders as a clickable link card.
 * This is intentionally a link-style ad (no tracking script) so the owner
 * can route users to sponsor landing pages or affiliate offers.
 */
export function BannerAdCard({
  ad,
  variant = "leaderboard",
  className,
}: BannerAdCardProps) {
  const [closed, setClosed] = useState(false);
  if (closed) return null;

  return (
    <a
      href={ad.href}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className={cn(
        "group relative block overflow-hidden rounded-xl border border-border/70 bg-card transition-colors hover:border-primary/50",
        variant === "leaderboard" ? "p-4 sm:p-5" : "p-3",
        className,
      )}
    >
      <span
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-r opacity-90 transition-opacity group-hover:opacity-100",
          ad.accent,
        )}
        aria-hidden="true"
      />
      <span className="relative flex flex-wrap items-center gap-4">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/20">
          <Megaphone className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span
              className={cn(
                "truncate font-semibold",
                variant === "leaderboard" ? "text-base" : "text-sm",
              )}
            >
              {ad.title}
            </span>
            <span className="rounded bg-foreground/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
              Ad
            </span>
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted-foreground">
            {ad.subtitle}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-transform group-hover:scale-[1.02]">
          {ad.cta}
          <ExternalLink className="size-3.5" />
        </span>
      </span>
      <button
        type="button"
        aria-label="Dismiss ad"
        onClick={(e) => {
          e.preventDefault();
          setClosed(true);
        }}
        className="absolute right-2 top-2 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground/70 transition-colors hover:bg-foreground/10 hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </a>
  );
}
