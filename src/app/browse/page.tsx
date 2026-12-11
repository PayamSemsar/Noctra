import type { Metadata } from "next";
import { Suspense } from "react";
import { PageShell } from "@/components/site/page-shell";
import { BrowseView } from "@/components/views/browse-view";

export const metadata: Metadata = {
  title: "Browse",
  description:
    "Browse the full Noctra catalog — filter manga, manhwa and comics by genre, status and popularity.",
  alternates: { canonical: "/browse" },
};

export default function BrowsePage() {
  return (
    <PageShell>
      <Suspense fallback={null}>
        <BrowseView />
      </Suspense>
    </PageShell>
  );
}
