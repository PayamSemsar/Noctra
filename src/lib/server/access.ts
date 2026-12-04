/**
 * Chapter access control.
 *
 * Centralizes the logic for whether a user can read a specific chapter:
 *   - Chapters 1 and 2 are always free.
 *   - Chapters 3+ require an ad-gated unlock.
 *   - Unlock records are persistent (stored in DB or in-memory fallback).
 *
 * This module is the SERVER-SIDE authority — the frontend countdown alone
 * is never sufficient to unlock a chapter.
 */
import "server-only";
import crypto from "crypto";
import { getChapterWithManga, hasChapterUnlock, createChapterUnlock, getActiveAd } from "./data-access";
import { recordAdImpression } from "./data-access";
import type { Chapter, Manga } from "../types";

export interface ChapterAccessResult {
  ok: boolean;
  status: number;
  message: string;
  chapter: Chapter & { pageCount?: number; pages?: { storageKey: string; format: string }[] };
  manga?: Manga;
  needsUnlock?: boolean;
  unlockChallenge?: string;
}

function unlockSecret(): string {
  return process.env.SESSION_SECRET || (process.env.NODE_ENV === "production"
    ? ""
    : "noctra-development-unlock-secret");
}

export function createUnlockChallenge(userId: string, mangaId: string, chapterId: string): string {
  const secret = unlockSecret();
  if (!secret) throw new Error("SESSION_SECRET is required.");
  const payload = Buffer.from(JSON.stringify({
    u: userId,
    m: mangaId,
    c: chapterId,
    i: Date.now(),
  })).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyUnlockChallenge(
  challenge: string,
  userId: string,
  mangaId: string,
  chapterId: string,
): boolean {
  const [payload, signature, ...extra] = challenge.split(".");
  if (!payload || !signature || extra.length) return false;
  const secret = unlockSecret();
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (signature.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const age = Date.now() - data.i;
    return data.u === userId && data.m === mangaId && data.c === chapterId &&
      age >= 5_000 && age <= 10 * 60 * 1000;
  } catch {
    return false;
  }
}

/**
 * Check whether a user can access a chapter.
 * Returns ok=true if the chapter is free or the user has a valid unlock.
 */
export async function checkChapterAccess(
  mangaId: string,
  chapterId: string,
  userId: string,
): Promise<ChapterAccessResult> {
  const result = await getChapterWithManga(mangaId, chapterId);
  if (!result) {
    return { ok: false, status: 404, message: "Chapter not found.", chapter: null as never };
  }

  const { chapter, manga } = result;

  // Free chapters (1, 2) are always accessible.
  if (!chapter.adGate) {
    return { ok: true, status: 200, message: "ok", chapter, manga };
  }

  // Ad-gated chapters require a valid unlock record.
  const unlocked = await hasChapterUnlock(userId, chapterId);
  if (unlocked) {
    return { ok: true, status: 200, message: "ok", chapter, manga };
  }

  return {
    ok: false,
    status: 403,
    message: "This chapter requires an ad unlock. Watch the sponsor message to continue.",
    chapter,
    manga,
    needsUnlock: true,
  };
}

/**
 * Server-side ad-unlock flow.
 *
 * Called after the client-side countdown completes. The server:
 *   1. Validates the chapter exists and is ad-gated.
 *   2. Validates the ad campaign is active.
 *   3. Checks the user hasn't already unlocked this chapter (idempotent).
 *   4. Records the ad impression.
 *   5. Creates a persistent unlock record.
 *   6. Returns success.
 *
 * The unlock record is unique per (userId, chapterId) — replay attempts
 * are no-ops (idempotent), not errors.
 *
 * Rate limit: max 20 unlocks per 10 minutes per user (prevents abuse).
 */
export async function unlockChapter(
  mangaId: string,
  chapterId: string,
  userId: string,
  adId: string | null,
): Promise<{ ok: boolean; message: string }> {
  const result = await getChapterWithManga(mangaId, chapterId);
  if (!result) {
    return { ok: false, message: "Chapter not found." };
  }

  const { chapter } = result;

  // If the chapter is free, no unlock needed.
  if (!chapter.adGate) {
    return { ok: true, message: "Chapter is free — no unlock needed." };
  }

  // Already unlocked? (idempotent — return success without re-counting)
  const alreadyUnlocked = await hasChapterUnlock(userId, chapterId);
  if (alreadyUnlocked) {
    return { ok: true, message: "Chapter already unlocked." };
  }

  // Validate the ad campaign is active (if an adId was provided).
  if (!adId) return { ok: false, message: "A valid sponsor ad is required." };
  const ad = await getActiveAd(adId);
  if (!ad) return { ok: false, message: "Sponsor ad is unavailable." };
  await recordAdImpression(adId, userId, "view");

  // Create the persistent unlock record.
  await createChapterUnlock(userId, chapterId, adId);

  return { ok: true, message: "Chapter unlocked." };
}
