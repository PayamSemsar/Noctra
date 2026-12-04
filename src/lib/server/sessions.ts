/**
 * Server-side session management.
 *
 * Replaces the stateless HMAC-only cookie with DB-backed sessions that
 * support:
 *   - Persistent session records
 *   - Maximum 3 active sessions per user
 *   - Session revocation (individual + all-others)
 *   - Automatic expiration
 *   - Device identification (user-agent + IP)
 *   - Last-active timestamps
 *
 * The session cookie still carries a token, but the token is now a
 * reference to a DB record (stored as a hash, not plaintext). The
 * server validates the session against the DB on every request.
 */
import "server-only";
import { cookies } from "next/headers";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { prismaAvailable } from "./db-check";
import { getUserById, toPublicUser } from "./data";
import type { User } from "../types";

const SESSION_COOKIE = "noctra_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_SESSIONS = 3;

// ----------------------------------------------------------------------- //
//  In-memory session fallback (dev only — when no DB)
// ----------------------------------------------------------------------- //

interface MemSession {
  id: string;
  userId: string;
  tokenHash: string;
  userAgent?: string;
  ip?: string;
  deviceLabel?: string;
  createdAt: number;
  lastActiveAt: number;
  expiresAt: number;
  revoked: boolean;
}
const MEM_SESSIONS: Map<string, MemSession> = new Map();

// ----------------------------------------------------------------------- //
//  Token generation + hashing
// ----------------------------------------------------------------------- //

function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function deviceLabelFromUA(ua?: string): string {
  if (!ua) return "Unknown device";
  if (/mobile/i.test(ua)) return "Mobile · " + browserFromUA(ua);
  return "Desktop · " + browserFromUA(ua);
}

function browserFromUA(ua: string): string {
  if (/edg/i.test(ua)) return "Edge";
  if (/chrome/i.test(ua)) return "Chrome";
  if (/safari/i.test(ua)) return "Safari";
  if (/firefox/i.test(ua)) return "Firefox";
  return "Browser";
}

// ----------------------------------------------------------------------- //
//  Create session (on login)
// ----------------------------------------------------------------------- //

export async function createSession(
  userId: string,
  ua?: string,
  ip?: string,
): Promise<void> {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const now = Date.now();
  const expiresAt = new Date(now + SESSION_TTL_MS);
  const deviceLabel = deviceLabelFromUA(ua);

  if (await prismaAvailable()) {
    await db.$transaction(async (tx) => {
      const activeSessions = await tx.session.findMany({
        where: { userId, revoked: false, expiresAt: { gt: new Date(now) } },
        orderBy: { lastActiveAt: "asc" },
      });
      if (activeSessions.length >= MAX_SESSIONS) {
        const toRevoke = activeSessions.slice(0, activeSessions.length - MAX_SESSIONS + 1);
        await tx.session.updateMany({
          where: { id: { in: toRevoke.map((s) => s.id) } },
          data: { revoked: true },
        });
      }
      await tx.session.create({
        data: {
          userId,
          tokenHash,
          userAgent: ua?.slice(0, 500),
          ip,
          deviceLabel,
          expiresAt,
          lastActiveAt: new Date(now),
        },
      });
    }, { isolationLevel: "Serializable" });
  } else {
    // In-memory fallback
    const active = Array.from(MEM_SESSIONS.values()).filter(
      (s) => s.userId === userId && !s.revoked && s.expiresAt > now,
    ).sort((a, b) => a.lastActiveAt - b.lastActiveAt);

    if (active.length >= MAX_SESSIONS) {
      const toRevoke = active.slice(0, active.length - MAX_SESSIONS + 1);
      for (const s of toRevoke) s.revoked = true;
    }

    const id = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    MEM_SESSIONS.set(id, {
      id, userId, tokenHash, userAgent: ua, ip, deviceLabel,
      createdAt: now, lastActiveAt: now, expiresAt: now + SESSION_TTL_MS,
      revoked: false,
    });
  }

  // Set the cookie.
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

// ----------------------------------------------------------------------- //
//  Validate session (on every request)
// ----------------------------------------------------------------------- //

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const tokenHash = hashToken(token);
  const now = new Date();

  if (await prismaAvailable()) {
    const session = await db.session.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!session) return null;
    if (session.revoked) return null;
    if (session.expiresAt <= now) return null;
    if (session.user.status === "banned") return null;

    // Update last-active timestamp (throttled — only every 5 minutes).
    const throttleMs = 5 * 60 * 1000;
    if (now.getTime() - session.lastActiveAt.getTime() > throttleMs) {
      await db.session.update({
        where: { id: session.id },
        data: { lastActiveAt: now },
      });
    }

    return toPublicUser({
      id: session.user.id,
      name: session.user.name ?? "",
      email: session.user.email,
      role: session.user.role,
      avatar: session.user.avatar,
      bio: session.user.bio,
      joinedAt: session.user.createdAt.toISOString(),
      status: session.user.status,
      bookmarksCount: 0,
      readsCount: 0,
      passwordHash: session.user.passwordHash,
    } as any);
  }

  // In-memory fallback
  const session = Array.from(MEM_SESSIONS.values()).find((s) => s.tokenHash === tokenHash);
  if (!session) return null;
  if (session.revoked) return null;
  if (session.expiresAt <= now.getTime()) return null;

  const rec = getUserById(session.userId);
  if (!rec || rec.status === "banned") return null;

  // Throttled last-active update
  if (now.getTime() - session.lastActiveAt > 5 * 60 * 1000) {
    session.lastActiveAt = now.getTime();
  }

  return toPublicUser(rec);
}

// ----------------------------------------------------------------------- //
//  Revoke session
// ----------------------------------------------------------------------- //

export async function revokeSession(sessionId: string, userId: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.session.updateMany({
      where: { id: sessionId, userId }, // ownership check
      data: { revoked: true },
    });
    return;
  }
  const s = MEM_SESSIONS.get(sessionId);
  if (s && s.userId === userId) s.revoked = true;
}

export async function revokeAllOtherSessions(userId: string, currentToken?: string): Promise<void> {
  const currentHash = currentToken ? hashToken(currentToken) : null;

  if (await prismaAvailable()) {
    await db.session.updateMany({
      where: {
        userId,
        revoked: false,
        ...(currentHash ? { NOT: { tokenHash: currentHash } } : {}),
      },
      data: { revoked: true },
    });
    return;
  }

  for (const s of MEM_SESSIONS.values()) {
    if (s.userId === userId && !s.revoked && s.tokenHash !== currentHash) {
      s.revoked = true;
    }
  }
}

export async function revokeAllSessions(userId: string): Promise<void> {
  if (await prismaAvailable()) {
    await db.session.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });
    return;
  }
  for (const s of MEM_SESSIONS.values()) {
    if (s.userId === userId) s.revoked = true;
  }
}

// ----------------------------------------------------------------------- //
//  Clear session cookie (logout)
// ----------------------------------------------------------------------- //

export async function clearSession(token?: string): Promise<void> {
  if (token) {
    const tokenHash = hashToken(token);
    if (await prismaAvailable()) {
      await db.session.updateMany({
        where: { tokenHash },
        data: { revoked: true },
      });
    } else {
      for (const s of MEM_SESSIONS.values()) {
        if (s.tokenHash === tokenHash) s.revoked = true;
      }
    }
  }
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// ----------------------------------------------------------------------- //
//  List active sessions (for profile → devices page)
// ----------------------------------------------------------------------- //

export interface SessionInfo {
  id: string;
  deviceLabel: string;
  ip?: string;
  createdAt: string;
  lastActiveAt: string;
  isCurrent: boolean;
}

export async function listSessions(userId: string, currentToken?: string): Promise<SessionInfo[]> {
  const currentHash = currentToken ? hashToken(currentToken) : null;
  const now = new Date();

  if (await prismaAvailable()) {
    const sessions = await db.session.findMany({
      where: { userId, revoked: false, expiresAt: { gt: now } },
      orderBy: { lastActiveAt: "desc" },
    });
    return sessions.map((s) => ({
      id: s.id,
      deviceLabel: s.deviceLabel ?? "Unknown device",
      ip: s.ip ?? undefined,
      createdAt: s.createdAt.toISOString(),
      lastActiveAt: s.lastActiveAt.toISOString(),
      isCurrent: s.tokenHash === currentHash,
    }));
  }

  return Array.from(MEM_SESSIONS.values())
    .filter((s) => s.userId === userId && !s.revoked && s.expiresAt > now.getTime())
    .sort((a, b) => b.lastActiveAt - a.lastActiveAt)
    .map((s) => ({
      id: s.id,
      deviceLabel: s.deviceLabel ?? "Unknown device",
      ip: s.ip,
      createdAt: new Date(s.createdAt).toISOString(),
      lastActiveAt: new Date(s.lastActiveAt).toISOString(),
      isCurrent: s.tokenHash === currentHash,
    }));
}

// ----------------------------------------------------------------------- //
//  Cookie helpers (for reading the token in API routes)
// ----------------------------------------------------------------------- //

export async function getSessionToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value;
}
