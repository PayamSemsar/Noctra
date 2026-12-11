import type { Metadata } from "next";
import { BareShell } from "@/components/site/page-shell";
import { ReaderView } from "@/components/views/reader-view";

// The reader is personalized (per-user watermarks) and disallowed in
// robots.txt — keep it out of the index and give it no canonical.
export const metadata: Metadata = {
  title: "Reader",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ mangaId: string; chapterId: string }> };

export default async function ReaderPage({ params }: Props) {
  const { mangaId, chapterId } = await params;
  return (
    <BareShell>
      <ReaderView mangaId={mangaId} chapterId={chapterId} />
    </BareShell>
  );
}
