"use client";

import { BareShell } from "@/components/site/page-shell";
import { AuthView } from "@/components/views/auth-view";

export default function SignupPage() {
  return (
    <BareShell>
      <AuthView initialMode="signup" />
    </BareShell>
  );
}
