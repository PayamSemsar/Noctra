// Domain types for Noctra.
// These mirror what the backend API is expected to return so the frontend
// can be wired up with minimal changes later.

export type ContentKind = "manga" | "manhwa" | "manhua" | "comic";

export type MangaStatus = "ongoing" | "completed" | "hiatus";

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface Chapter {
  id: string;
  mangaId: string;
  number: number;
  title: string;
  // Pages of the chapter. In a real backend these would be image URLs.
  // For the frontend demo we use generated SVG data URIs so the reader
  // works without a backend. Replace with `string[]` of image URLs.
  pages: string[];
  publishedAt: string; // ISO date
  // Whether the viewer must watch an ad before reading this chapter.
  adGate: boolean;
  views: number;
}

export interface Manga {
  id: string;
  slug: string;
  title: string;
  altTitles?: string[];
  cover: string;
  banner?: string;
  kind: ContentKind;
  status: MangaStatus;
  author: string;
  artist?: string;
  year: number;
  rating: number; // 0-10
  follows: number;
  views: number;
  description: string;
  genres: string[]; // genre ids
  chapters: Chapter[];
  featured?: boolean;
  trending?: boolean;
  updatedAt: string; // ISO date of latest chapter
}

export interface BannerAd {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  cta: string;
  accent: string; // tailwind gradient classes
  // Admin-manageable state
  active: boolean;
  placement: "leaderboard" | "inline" | "reader";
  impressions: number;
  clicks: number;
}

export type Role = "admin" | "owner" | "user";
export type UserStatus = "active" | "banned";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  bio?: string;
  joinedAt: string; // ISO date
}

export interface ManagedUser extends User {
  status: "active" | "banned";
  bookmarksCount: number;
  readsCount: number;
}

// Note: Routing is now file-based (Next.js App Router). There is no
// client-side Route union — each page is its own file under src/app/.

