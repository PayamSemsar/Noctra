"use client";

import { Suspense, useEffect } from "react";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { useApp } from "@/lib/store";

/**
 * Shared shell for pages that show the global navbar + footer.
 * Reader and auth pages render their own chrome and skip this wrapper.
 */
export function PageShell({ children }: { children: React.ReactNode }) {
  const refreshAuth = useApp((s) => s.refreshAuth);
  const loadManga = useApp((s) => s.loadManga);

  // On first mount, restore the session from the httpOnly cookie and
  // hydrate the catalog cache from the API.
  useEffect(() => {
    refreshAuth();
    loadManga();
  }, [refreshAuth, loadManga]);

  return (
    <>
      <Suspense fallback={<div className="h-16 border-b border-border/70" />}>
        <Navbar />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}

/**
 * Bare shell for pages that manage their own chrome (reader, auth).
 * Still restores the session so auth state is available.
 */
export function BareShell({ children }: { children: React.ReactNode }) {
  const refreshAuth = useApp((s) => s.refreshAuth);
  const loadManga = useApp((s) => s.loadManga);

  useEffect(() => {
    refreshAuth();
    loadManga();
  }, [refreshAuth, loadManga]);

  return <main className="flex-1">{children}</main>;
}
