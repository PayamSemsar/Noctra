/**
 * Prisma availability check.
 *
 * In development without MySQL, the DATABASE_URL may point to a
 * non-existent or unreachable database. This module checks whether
 * Prisma can actually connect and caches the result.
 *
 * When Prisma is NOT available, the data-access layer falls back to
 * the in-memory store so the app remains functional for development
 * and preview purposes.
 *
 * In production, if Prisma is not available, the app should fail fast.
 */
import "server-only";
import { db } from "@/lib/db";

let _checked = false;
let _available = false;

export async function prismaAvailable(): Promise<boolean> {
  // In production, we always require Prisma — no fallback.
  if (process.env.NODE_ENV === "production") {
    return true; // Let Prisma throw if the DB is down — fail fast.
  }

  if (_checked) return _available;

  try {
    // Simple connectivity check — timeout after 2 seconds.
    await Promise.race([
      db.$queryRaw`SELECT 1`,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("DB timeout")), 2000),
      ),
    ]);
    _available = true;
  } catch {
    _available = false;
    // Silently fall back to in-memory in dev.
  }
  _checked = true;
  return _available;
}

/** Force re-check (useful after DB is started). */
export function resetPrismaCheck(): void {
  _checked = false;
  _available = false;
}
