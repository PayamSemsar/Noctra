/**
 * Auth + security helpers for the API routes.
 *
 * Session management is delegated to sessions.ts (DB-backed with
 * device management and revocation). This module provides:
 *   - getCurrentUser / requireUser / requireAdmin (auth guards)
 *   - Rate limiting (in-memory for dev; MySQL-backed for prod)
 *   - Input sanitization (XSS prevention)
 *   - CSRF protection for cookie-authenticated mutations
 *   - ETag generation
 *   - withHandler wrapper (error handling + rate limiting + CSRF)
 */
import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser as getSessionUser, getSessionToken, createSession, clearSession } from "./sessions";
import { toPublicUser, toManagedUser, verifyPassword, type UserRecord } from "./data";
import { getUserByEmail as getDbUserByEmail } from "./data-access";
import type { User } from "../types";
// Re-export pure utilities for backward compatibility with existing routes.
export { sanitizeString, checkRateLimit, clientIp, ApiError, hashString } from "./utils";
import { sanitizeString, checkRateLimit, clientIp, ApiError, hashString } from "./utils";
// Re-export session functions for routes that need them.
export { createSession, clearSession, getSessionToken } from "./sessions";

// ----------------------------------------------------------------------- //
//  Auth guards
// ----------------------------------------------------------------------- //

export async function getCurrentUser(): Promise<User | null> {
  return getSessionUser();
}

export async function requireUser(): Promise<User> {
  const u = await getCurrentUser();
  if (!u) throw new ApiError(401, "Not authenticated.");
  return u;
}

export async function requireAdmin(): Promise<User> {
  const u = await requireUser();
  if (u.role !== "admin" && u.role !== "owner")
    throw new ApiError(403, "Admin access required.");
  return u;
}

export async function requireOwner(): Promise<User> {
  const u = await requireUser();
  if (u.role !== "owner")
    throw new ApiError(403, "Owner access required.");
  return u;
}

/** Authenticate email + password. Returns the user or null. */
export async function authenticate(email: string, password: string): Promise<User | null> {
  const rec = await getDbUserByEmail(email);
  if (!rec) return null;
  if (!verifyPassword(rec, password)) return null;
  if (rec.status === "banned") return null;
  return toPublicUser(rec);
}

// ----------------------------------------------------------------------- //
//  Rate limiting + input sanitization are in ./utils (re-exported above).
//  CSRF protection
// ----------------------------------------------------------------------- //

/**
 * CSRF protection for cookie-authenticated state-changing requests.
 *
 * Noctra uses cookie-based auth, which makes POST/PATCH/DELETE endpoints
 * vulnerable to CSRF. We use the double-submit cookie pattern:
 *
 * 1. A CSRF token is generated server-side and sent as a non-httpOnly
 *    cookie (so client JS can read it).
 * 2. The client includes the token in an X-CSRF-Token header on
 *    state-changing requests.
 * 3. The server compares the header token to the cookie token.
 *
 * Since the app is same-origin (no cross-origin requests needed),
 * this is sufficient. The CSP also restricts connect-src to 'self'.
 */
const CSRF_COOKIE = "noctra_csrf";

export function generateCsrfToken(): string {
  return crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
}

export async function ensureCsrfCookie(): Promise<string> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const existing = store.get(CSRF_COOKIE)?.value;
  if (existing) return existing;
  const token = generateCsrfToken();
  store.set(CSRF_COOKIE, token, {
    httpOnly: false, // client JS needs to read this
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  });
  return token;
}

export async function validateCsrf(req: NextRequest): Promise<boolean> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const cookieToken = store.get(CSRF_COOKIE)?.value;
  const headerToken = req.headers.get("x-csrf-token");
  if (!cookieToken || !headerToken) return false;
  if (cookieToken !== headerToken) return false;

  return validateRequestOrigin(req);
}

export function validateRequestOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const expectedOrigin = req.nextUrl.origin;
  let source: string | null = origin;
  if (!source && referer) {
    try {
      source = new URL(referer).origin;
    } catch {
      source = "invalid";
    }
  }
  return source === null || source === expectedOrigin;
}

// ----------------------------------------------------------------------- //
//  API response helpers (ApiError is re-exported from ./utils)
// ----------------------------------------------------------------------- //

export function jsonResponse(
  data: unknown,
  init?: { status?: number; headers?: Record<string, string> },
): NextResponse {
  const body = JSON.stringify(data);
  const etag = `"${hashString(body)}"`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ETag: etag,
    ...init?.headers,
  };
  return new NextResponse(body, { status: init?.status ?? 200, headers });
}

export function checkETag(req: NextRequest, etag: string): boolean {
  const inm = req.headers.get("if-none-match");
  return inm === etag || inm === "*";
}

// ----------------------------------------------------------------------- //
//  withHandler — wraps route handlers with error handling, rate limiting,
//  auth, and CSRF protection.
// ----------------------------------------------------------------------- //

const STATE_CHANGING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

export function withHandler(
  handler: (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>,
  opts?: {
    rateLimit?: { max: number; windowMs: number };
    requireAuth?: boolean;
    requireAdmin?: boolean;
    csrf?: boolean; // default: true for state-changing methods
  },
) {
  return async (
    req: NextRequest,
    ctx: { params: Promise<Record<string, string>> },
  ): Promise<Response> => {
    try {
      if (STATE_CHANGING_METHODS.has(req.method) && !validateRequestOrigin(req)) {
        throw new ApiError(403, "Cross-origin request blocked.");
      }

      // Rate limiting
      if (opts?.rateLimit) {
        const ip = clientIp(req);
        const rl = checkRateLimit(ip, opts.rateLimit.max, opts.rateLimit.windowMs);
        if (!rl.ok) {
          return jsonResponse(
            { detail: "Too many requests. Please slow down." },
            {
              status: 429,
              headers: { "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)) },
            },
          );
        }
      }

      // CSRF protection for state-changing requests
      const csrfEnabled = opts?.csrf !== false;
      if (csrfEnabled && STATE_CHANGING_METHODS.has(req.method)) {
        const valid = await validateCsrf(req);
        if (!valid) {
          throw new ApiError(403, "CSRF token missing or invalid.");
        }
      }

      // Auth enforcement
      if (opts?.requireAdmin) {
        await requireAdmin();
      } else if (opts?.requireAuth) {
        await requireUser();
      }

      return await handler(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) {
        return jsonResponse({ detail: e.message }, { status: e.status });
      }
      console.error("[API error]", e);
      return jsonResponse({ detail: "Internal server error." }, { status: 500 });
    }
  };
}

// Re-export data helpers for backward compatibility
export { toPublicUser, toManagedUser };
export type { UserRecord };
