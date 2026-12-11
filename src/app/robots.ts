import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

const BASE_URL = siteUrl;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/browse", "/manga"],
        disallow: [
          "/admin",
          "/profile",
          "/reader",
          "/api/",
          "/login",
          "/signup",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
