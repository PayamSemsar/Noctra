import type { Metadata } from "next";
import { PageShell } from "@/components/site/page-shell";
import { DetailView } from "@/components/views/detail-view";
import { getMangaById } from "@/lib/server/data-access";
import { KIND_LABEL } from "@/lib/mock-data";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const manga = await getMangaById(id);
  if (!manga) return { title: "Series not found" };

  const description =
    manga.description ||
    `Read ${manga.title} online free on Noctra. ${KIND_LABEL[manga.kind]} by ${manga.author}, updated daily with the latest chapters.`;

  return {
    title: manga.title,
    description,
    // Page-level canonical — the root layout no longer forces "/".
    alternates: { canonical: `/manga/${id}` },
    openGraph: {
      title: `${manga.title} · Noctra`,
      description,
      url: `/manga/${id}`,
      images: [{ url: manga.cover }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${manga.title} · Noctra`,
      description,
    },
  };
}

export default async function MangaDetailPage({ params }: Props) {
  const { id } = await params;
  return (
    <PageShell>
      <DetailView mangaId={id} />
    </PageShell>
  );
}
