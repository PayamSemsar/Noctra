"use client";

import { use } from "react";
import { PageShell } from "@/components/site/page-shell";
import { DetailView } from "@/components/views/detail-view";

export default function MangaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <PageShell>
      <DetailView mangaId={id} />
    </PageShell>
  );
}
