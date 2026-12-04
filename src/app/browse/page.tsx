"use client";

import { Suspense } from "react";
import { PageShell } from "@/components/site/page-shell";
import { BrowseView } from "@/components/views/browse-view";

export default function BrowsePage() {
  return (
    <PageShell>
      <Suspense fallback={null}>
        <BrowseView />
      </Suspense>
    </PageShell>
  );
}
