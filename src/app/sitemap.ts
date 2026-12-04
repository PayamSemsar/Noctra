import type { MetadataRoute } from "next";
import { MANGA } from "@/lib/mock-data";

const BASE_URL = process.env.NEXT_PUBLIC_URL || "https://noctra.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${BASE_URL}/browse`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
  ];

  // Crawlable public manga detail pages.
  const mangaPages: MetadataRoute.Sitemap = MANGA.map((m) => ({
    url: `${BASE_URL}/manga/${m.id}`,
    lastModified: new Date(m.updatedAt),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticPages, ...mangaPages];
}
