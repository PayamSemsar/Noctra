// Single source of truth for the canonical site URL.
// Used by layout.tsx (metadataBase), robots.ts and sitemap.ts so they can never disagree.
// Set NEXT_PUBLIC_URL per environment (see .env.example); falls back to the prod domain.
export const siteUrl = (process.env.NEXT_PUBLIC_URL || "https://noctra.app").replace(/\/$/, "");
