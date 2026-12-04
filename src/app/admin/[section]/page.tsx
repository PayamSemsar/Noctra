"use client";

import { use } from "react";
import { PageShell } from "@/components/site/page-shell";
import { AdminView } from "@/components/views/admin-view";
import type { Section } from "@/components/views/admin-view";

const VALID: Section[] = ["overview", "manga", "chapters", "users", "ads"];

export default function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = use(params);
  const safe = (VALID.includes(section as Section) ? section : "overview") as Section;
  return (
    <PageShell>
      <AdminView section={safe} />
    </PageShell>
  );
}
