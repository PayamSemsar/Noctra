"use client";

import { create } from "zustand";
import type { BannerAd, ManagedUser, Manga, Role, User } from "./types";
import { api, ApiError } from "./api-client";
// The catalog/genres/ads are seeded from the shared mock module so the
// first paint is instant (server-rendered). Mutations flow through the
// API routes and update this cache.
import { MANGA as SEED_MANGA, BANNER_ADS as SEED_ADS, GENRES as SEED_GENRES } from "./mock-data";

interface AppState {
  // Search
  search: string;
  setSearch: (q: string) => void;

  // ---- Auth ----
  authUser: User | null;
  authLoading: boolean;
  authInitialized: boolean;
  refreshAuth: () => Promise<User | null>;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signup: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (
    patch: Partial<Pick<User, "name" | "email" | "bio" | "avatar">> & { password?: string },
  ) => Promise<{ ok: boolean; error?: string }>;

  // ---- Catalog (seeded from mock-data for instant first paint; the API
  //      is the source of truth for mutations) ----
  manga: Manga[];
  mangaLoading: boolean;
  loadManga: () => Promise<void>;

  // ---- Genres (static seed) ----
  genres: typeof SEED_GENRES;

  // ---- Bookmarks (per signed-in reader) ----
  bookmarks: string[];
  bookmarksLoading: boolean;
  loadBookmarks: () => Promise<void>;
  toggleBookmark: (mangaId: string) => Promise<void>;
  isBookmarked: (mangaId: string) => boolean;

  // ---- Reading history ----
  recentlyRead: { mangaId: string; chapterId: string; at: number }[];
  historyLoading: boolean;
  loadHistory: () => Promise<void>;
  markRead: (mangaId: string, chapterId: string) => void;
  clearHistory: () => Promise<void>;

  // ---- Chapter unlock (server-side ad-gate validation) ----
  unlockChapter: (mangaId: string, chapterId: string, challenge: string, adId?: string | null) => Promise<{ ok: boolean; error?: string }>;
  fetchChapter: (mangaId: string, chapterId: string) => Promise<{ pages: string[]; needsUnlock: boolean; unlockChallenge?: string } | null>;

  // ---- Admin: users ----
  users: ManagedUser[];
  usersLoading: boolean;
  loadUsers: () => Promise<void>;
  setUserStatus: (userId: string, status: "active" | "banned") => Promise<void>;
  setUserRole: (userId: string, role: Role) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;

  // ---- Admin: ads ----
  ads: BannerAd[];
  adsLoading: boolean;
  loadAds: (admin?: boolean) => Promise<void>;
  toggleAd: (id: string) => Promise<void>;
  upsertAd: (ad: BannerAd) => Promise<void>;
  deleteAd: (id: string) => Promise<void>;

  // ---- Admin: manga CRUD ----
  addManga: (m: Manga) => Promise<void>;
  deleteManga: (id: string) => Promise<void>;
  addChapter: (
    mangaId: string,
    number: number,
    title: string,
    adGate: boolean,
  ) => Promise<void>;
  deleteChapter: (mangaId: string, chapterId: string) => Promise<void>;

  // Mobile menu
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (v: boolean) => void;
}

function errMsg(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return "Something went wrong.";
}

export const useApp = create<AppState>((set, get) => ({
  search: "",
  setSearch: (q) => set({ search: q }),

  // ---- Auth ----
  authUser: null,
  authLoading: false,
  authInitialized: false,
  refreshAuth: async () => {
    set({ authLoading: true });
    try {
      const { user } = await api.get<{ user: User | null }>("/api/auth/me");
      set({ authUser: user, authLoading: false, authInitialized: true });
      // If a session was restored, hydrate the user's library data.
      if (user) {
        get().loadBookmarks();
        get().loadHistory();
      }
      return user;
    } catch {
      set({ authUser: null, authLoading: false, authInitialized: true });
      return null;
    }
  },
  login: async (email, password) => {
    try {
      const { user } = await api.post<{ user: User }>("/api/auth/login", { email, password });
      set({ authUser: user });
      // Load bookmarks/history for the freshly signed-in user.
      get().loadBookmarks();
      get().loadHistory();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errMsg(e) };
    }
  },
  signup: async (name, email, password) => {
    try {
      const { user } = await api.post<{ user: User }>("/api/auth/signup", { name, email, password });
      set({ authUser: user });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errMsg(e) };
    }
  },
  logout: async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {}
    set({ authUser: null, bookmarks: [], recentlyRead: [] });
  },
  updateProfile: async (patch) => {
    try {
      const user = await api.patch<User>("/api/profile/me", patch);
      set({ authUser: user });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errMsg(e) };
    }
  },

  // ---- Catalog ----
  manga: SEED_MANGA,
  mangaLoading: false,
  loadManga: async () => {
    if (get().mangaLoading) return;
    set({ mangaLoading: true });
    try {
      const { items } = await api.get<{ items: Manga[] }>("/api/manga?limit=100");
      if (items.length > 0) set({ manga: items });
      set({ mangaLoading: false });
    } catch {
      set({ mangaLoading: false });
    }
  },

  // ---- Genres ----
  genres: SEED_GENRES,

  // ---- Bookmarks ----
  bookmarks: [],
  bookmarksLoading: false,
  loadBookmarks: async () => {
    if (!get().authUser) return;
    set({ bookmarksLoading: true });
    try {
      const list = await api.get<Manga[]>("/api/profile/bookmarks");
      set({ bookmarks: list.map((m) => m.id), bookmarksLoading: false });
    } catch {
      set({ bookmarksLoading: false });
    }
  },
  toggleBookmark: async (mangaId) => {
    if (!get().authUser) return;
    try {
      const ids = await api.post<string[]>("/api/profile/bookmarks", { mangaId });
      set({ bookmarks: ids });
    } catch {}
  },
  isBookmarked: (mangaId) => get().bookmarks.includes(mangaId),

  // ---- History ----
  recentlyRead: [],
  historyLoading: false,
  loadHistory: async () => {
    if (!get().authUser) return;
    set({ historyLoading: true });
    try {
      const list = await api.get<{ mangaId: string; chapterId: string; at: number }[]>("/api/profile/history");
      set({ recentlyRead: list, historyLoading: false });
    } catch {
      set({ historyLoading: false });
    }
  },
  markRead: (mangaId, chapterId) => {
    // Optimistic local update; the API records the read when the chapter
    // endpoint is hit (GET /api/manga/[id]/chapters/[chapterId]).
    set((s) => ({
      recentlyRead: [
        { mangaId, chapterId, at: Date.now() },
        ...s.recentlyRead.filter(
          (r) => !(r.mangaId === mangaId && r.chapterId === chapterId),
        ),
      ].slice(0, 24),
    }));
  },
  clearHistory: async () => {
    try {
      await api.del("/api/profile/history");
      set({ recentlyRead: [] });
    } catch {}
  },

  // ---- Chapter unlock ----
  fetchChapter: async (mangaId, chapterId) => {
    try {
      const ch = await api.get<{ pages: string[]; needsUnlock: boolean; unlockChallenge?: string }>(
        `/api/manga/${mangaId}/chapters/${chapterId}`,
      );
      return ch;
    } catch {
      return null;
    }
  },
  unlockChapter: async (mangaId, chapterId, challenge, adId = null) => {
    try {
      await api.post(`/api/manga/${mangaId}/chapters/${chapterId}/unlock`, { adId, challenge });
      return { ok: true };
    } catch (e) {
      return { ok: false, error: errMsg(e) };
    }
  },

  // ---- Admin: users ----
  users: [],
  usersLoading: false,
  loadUsers: async () => {
    if (get().usersLoading || get().users.length > 0) return;
    set({ usersLoading: true });
    try {
      const list = await api.get<ManagedUser[]>("/api/admin/users");
      set({ users: list, usersLoading: false });
    } catch {
      set({ usersLoading: false });
    }
  },
  setUserStatus: async (userId, status) => {
    try {
      const u = await api.patch<ManagedUser>(`/api/admin/users/${userId}/status`, { status });
      set((s) => ({ users: s.users.map((x) => (x.id === userId ? u : x)) }));
    } catch {}
  },
  setUserRole: async (userId, role) => {
    try {
      const u = await api.patch<ManagedUser>(`/api/admin/users/${userId}/role`, { role });
      set((s) => ({ users: s.users.map((x) => (x.id === userId ? u : x)) }));
    } catch {}
  },
  deleteUser: async (userId) => {
    try {
      await api.del(`/api/admin/users/${userId}`);
      set((s) => ({ users: s.users.filter((x) => x.id !== userId) }));
    } catch {}
  },

  // ---- Admin: ads ----
  ads: SEED_ADS,
  adsLoading: false,
  loadAds: async (admin = false) => {
    set({ adsLoading: true });
    try {
      const list = await api.get<BannerAd[]>(admin ? "/api/admin/ads" : "/api/ads");
      set({ ads: list, adsLoading: false });
    } catch {
      set({ adsLoading: false });
    }
  },
  toggleAd: async (id) => {
    const ad = get().ads.find((a) => a.id === id);
    if (!ad) return;
    try {
      const updated = await api.patch<BannerAd>(`/api/admin/ads/${id}`, { active: !ad.active });
      set((s) => ({ ads: s.ads.map((a) => (a.id === id ? updated : a)) }));
    } catch {}
  },
  upsertAd: async (ad) => {
    try {
      if (get().ads.some((a) => a.id === ad.id)) {
        const updated = await api.patch<BannerAd>(`/api/admin/ads/${ad.id}`, ad);
        set((s) => ({ ads: s.ads.map((a) => (a.id === ad.id ? updated : a)) }));
      } else {
        const created = await api.post<BannerAd>("/api/admin/ads", ad);
        set((s) => ({ ads: [created, ...s.ads] }));
      }
    } catch {}
  },
  deleteAd: async (id) => {
    try {
      await api.del(`/api/admin/ads/${id}`);
      set((s) => ({ ads: s.ads.filter((a) => a.id !== id) }));
    } catch {}
  },

  // ---- Admin: manga CRUD ----
  addManga: async (m) => {
    try {
      // Transform the client-built Manga into the API's create payload.
      const payload = {
        title: m.title,
        altTitles: m.altTitles,
        cover: m.cover,
        kind: m.kind,
        status: m.status,
        author: m.author,
        year: m.year,
        description: m.description,
        genres: m.genres,
        featured: m.featured,
        trending: m.trending,
        adGateFirst: m.chapters[0]?.adGate ?? false,
      };
      const created = await api.post<Manga>("/api/manga", payload);
      set((s) => ({ manga: [created, ...s.manga] }));
    } catch {}
  },
  deleteManga: async (id) => {
    try {
      await api.del(`/api/manga/${id}`);
      set((s) => ({ manga: s.manga.filter((m) => m.id !== id) }));
    } catch {}
  },
  addChapter: async (mangaId, number, title, adGate) => {
    try {
      const ch = await api.post<import("./types").Chapter>(`/api/manga/${mangaId}/chapters`, { number, title, adGate });
      set((s) => ({
        manga: s.manga.map((m) =>
          m.id === mangaId
            ? { ...m, chapters: [...m.chapters, ch].sort((a, b) => a.number - b.number) }
            : m,
        ),
      }));
    } catch {}
  },
  deleteChapter: async (mangaId, chapterId) => {
    try {
      await api.del(`/api/manga/${mangaId}/chapters/${chapterId}`);
      set((s) => ({
        manga: s.manga.map((m) =>
          m.id === mangaId
            ? { ...m, chapters: m.chapters.filter((c) => c.id !== chapterId) }
            : m,
        ),
      }));
    } catch {}
  },

  mobileMenuOpen: false,
  setMobileMenuOpen: (v) => set({ mobileMenuOpen: v }),
}));

// ---- Convenience selectors -----------------------------------------------

export const useMangaList = () => useApp((s) => s.manga);

export const useManga = (id: string) =>
  useApp((s) => s.manga.find((m) => m.id === id));

export const useChapter = (mangaId: string, chapterId: string) =>
  useApp((s) =>
    s.manga.find((m) => m.id === mangaId)?.chapters.find((c) => c.id === chapterId),
  );
