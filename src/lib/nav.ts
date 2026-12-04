"use client";

/**
 * Navigation helper that mirrors the old `useApp((s) => s.navigate)` API
 * but uses the Next.js App Router under the hood. This lets the existing
 * view components keep their `navigate(...)` calls with minimal changes.
 */
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { ContentKind } from "./types";

// Keep the old Route shape as a plain type for call-site compatibility.
type Route =
  | { name: "home" }
  | { name: "browse"; query?: string; genre?: string; kind?: ContentKind }
  | { name: "detail"; mangaId: string }
  | { name: "reader"; mangaId: string; chapterId: string }
  | { name: "auth"; mode: "login" | "signup" }
  | { name: "admin"; section?: "overview" | "manga" | "chapters" | "users" | "ads" }
  | { name: "profile"; section?: "info" | "saved" | "history" };

export function useNav() {
  const router = useRouter();

  const navigate = useCallback(
    (route: Route) => {
      switch (route.name) {
        case "home":
          router.push("/");
          break;
        case "browse": {
          const params = new URLSearchParams();
          if (route.query) params.set("q", route.query);
          if (route.genre) params.set("genre", route.genre);
          if (route.kind) params.set("kind", route.kind);
          const qs = params.toString();
          router.push(qs ? `/browse?${qs}` : "/browse");
          break;
        }
        case "detail":
          router.push(`/manga/${route.mangaId}`);
          break;
        case "reader":
          router.push(`/reader/${route.mangaId}/${route.chapterId}`);
          break;
        case "auth":
          router.push(route.mode === "signup" ? "/signup" : "/login");
          break;
        case "admin":
          router.push(route.section ? `/admin/${route.section}` : "/admin");
          break;
        case "profile":
          router.push(route.section ? `/profile/${route.section}` : "/profile");
          break;
      }
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    },
    [router],
  );

  const back = useCallback(() => {
    router.back();
  }, [router]);

  return { navigate, back };
}
