"use client";

import { use } from "react";
import { PageShell } from "@/components/site/page-shell";
import { ProfileView } from "@/components/views/profile-view";
import type { Section } from "@/components/views/profile-view";

const VALID: Section[] = ["info", "saved", "history"];

export default function ProfileSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = use(params);
  const safe = (VALID.includes(section as Section) ? section : "info") as Section;
  return (
    <PageShell>
      <ProfileView section={safe} />
    </PageShell>
  );
}
