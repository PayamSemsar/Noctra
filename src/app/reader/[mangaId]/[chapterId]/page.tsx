"use client";

import { use } from "react";
import { BareShell } from "@/components/site/page-shell";
import { ReaderView } from "@/components/views/reader-view";

export default function ReaderPage({
  params,
}: {
  params: Promise<{ mangaId: string; chapterId: string }>;
}) {
  const { mangaId, chapterId } = use(params);
  return (
    <BareShell>
      <ReaderView mangaId={mangaId} chapterId={chapterId} />
    </BareShell>
  );
}
