"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/site/page-shell";
import { AdminView } from "@/components/views/admin-view";

export default function AdminIndexPage() {
  const router = useRouter();
  // Redirect /admin → /admin/overview so the section is explicit.
  useEffect(() => {
    router.replace("/admin/overview");
  }, [router]);
  return (
    <PageShell>
      <AdminView section="overview" />
    </PageShell>
  );
}
