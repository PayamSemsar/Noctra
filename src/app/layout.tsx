import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { siteUrl } from "@/lib/site-url";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap", // font-display: swap — avoids FOIT, shows fallback instantly
  preload: true,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false, // only the body font is preloaded (mono is rarely above-the-fold)
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // Brand mark mirrored from components/site/logo.tsx.
  icons: { icon: "/logo.svg" },
  title: {
    default: "Noctra — Read Manga, Manhwa & Comics Online",
    template: "%s · Noctra",
  },
  description:
    "Noctra is a free online reader for manga, manhwa, manhua and comics. Discover new series, follow ongoing titles, and read the latest chapters updated daily.",
  keywords: [
    "manga",
    "manhwa",
    "manhua",
    "comics",
    "webtoon",
    "read manga online",
    "manga reader",
    "latest chapters",
    "Noctra",
  ],
  authors: [{ name: "Noctra" }],
  creator: "Noctra",
  applicationName: "Noctra",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  // NOTE: no root-level canonical here — canonical: "/" pointed every URL at
  // the homepage. Pages that need one set their own alternates.canonical.
  openGraph: {
    title: "Noctra — Read Manga, Manhwa & Comics Online",
    description:
      "Discover and read thousands of manga, manhwa and comics. Updated daily with the latest chapters.",
    url: siteUrl,
    siteName: "Noctra",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Noctra — Read Manga, Manhwa & Comics Online",
    description:
      "Discover and read thousands of manga, manhwa and comics. Updated daily with the latest chapters.",
  },
  category: "entertainment",
};

export const viewport: Viewport = {
  // sRGB equivalent of --background: oklch(0.16 0.012 280) — avoids a tint flash on mobile.
  themeColor: "#0C0D12",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        {children}
        <Sonner />
      </body>
    </html>
  );
}
