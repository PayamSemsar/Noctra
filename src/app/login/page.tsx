"use client";

import { BareShell } from "@/components/site/page-shell";
import { AuthView } from "@/components/views/auth-view";

export default function LoginPage() {
  return (
    <BareShell>
      <AuthView initialMode="login" />
    </BareShell>
  );
}
