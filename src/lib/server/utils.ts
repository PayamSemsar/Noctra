/**
 * Pure server-side utility functions (no Next.js imports).
 *
 * Extracted from auth.ts so they can be tested in isolation without
 * pulling in next/headers, next/server, etc.
 */

/** Strip HTML tags and trim. Prevents stored XSS from user-submitted text. */
export function sanitizeString(s: string): string {
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim();
}

// ---- Rate limiting (in-memory, per-IP) ----

interface RateBucket {
  count: number;
  resetAt: number;
}
const RATE_BUCKETS = new Map<string, RateBucket>();

if (typeof setInterval !== "undefined") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, b] of RATE_BUCKETS) {
      if (b.resetAt < now) RATE_BUCKETS.delete(key);
    }
  }, 60_000);
  if (timer && typeof timer.unref === "function") timer.unref();
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): { ok: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  const bucket = RATE_BUCKETS.get(key);
  if (!bucket || bucket.resetAt < now) {
    RATE_BUCKETS.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: maxRequests - 1, resetAt: now + windowMs };
  }
  if (bucket.count >= maxRequests) {
    return { ok: false, remaining: 0, resetAt: bucket.resetAt };
  }
  bucket.count++;
  return { ok: true, remaining: maxRequests - bucket.count, resetAt: bucket.resetAt };
}

export function clientIp(req: { headers: { get: (k: string) => string | null } }): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

// ---- API error ----

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// ---- Hashing (for ETags) ----

export function hashString(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h).toString(36);
}
