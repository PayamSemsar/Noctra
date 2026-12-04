"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/site/page-shell";
import { ProfileView } from "@/components/views/profile-view";

export default function ProfileIndexPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/profile/info");
  }, [router]);
  return (
    <PageShell>
      <ProfileView section="info" />
    </PageShell>
  );
}
