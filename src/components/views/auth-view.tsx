"use client";

import { useEffect, useState } from "react";
import {
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  Shield,
  Crown,
  LogIn,
  UserPlus,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Logo } from "@/components/site/logo";
import { useApp } from "@/lib/store"
import { useNav } from "@/lib/nav";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Demo credentials come from /api/auth/demo (env-gated server-side) —
// never hardcoded in the client bundle. Empty in production deployments.
interface DemoAccount {
  label: string;
  email: string;
  password: string;
  role: "owner" | "user" | "admin";
}

interface AuthViewProps {
  initialMode: "login" | "signup";
}

export function AuthView({ initialMode }: AuthViewProps) {
  const { navigate } = useNav();
  const { back } = useNav();
  const canGoBack = () => typeof window !== "undefined" && window.history.length > 1;
  const login = useApp((s) => s.login);
  const signup = useApp((s) => s.signup);

  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/demo")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setDemoAccounts(data);
      })
      .catch(() => {
        // Demo panel stays hidden when the endpoint is unavailable.
      });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res =
        mode === "login"
          ? await login(email, password)
          : await signup(name, email, password);
      if (!res.ok) {
        setError(res.error ?? (mode === "login" ? "Login failed." : "Sign up failed."));
        setBusy(false);
        return;
      }
      toast.success(mode === "login" ? "Welcome back to Noctra." : "Account created. Welcome aboard!");
      navigate({ name: "home" });
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  };

  const fillDemo = (acc: DemoAccount) => {
    setMode("login");
    setEmail(acc.email);
    setPassword(acc.password);
    setError(null);
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      {/* Decorative backdrop */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-32 top-10 size-96 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -right-24 bottom-0 size-96 rounded-full bg-fuchsia-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-grid opacity-40" />
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16 lg:px-8">
        {/* Left: pitch */}
        <div className="hidden flex-col gap-6 lg:flex">
          <button
            onClick={() => (canGoBack() ? back() : navigate({ name: "home" }))}
            className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to Noctra
          </button>
          <Logo />
          <h1 className="text-balance text-4xl font-black leading-tight lg:text-5xl">
            Your next favorite chapter is{" "}
            <span className="text-primary">one click away.</span>
          </h1>
          <p className="max-w-md text-muted-foreground">
            Sign in to sync your bookmarks across devices, resume reading from
            any chapter, and unlock ad-gated releases.
          </p>
          <ul className="space-y-3">
            {[
              "Resume chapters right where you left off",
              "Bookmark series and get notified of updates",
              "Owner accounts get a full admin control panel",
            ].map((t) => (
              <li key={t} className="flex items-center gap-3 text-sm">
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <CheckCircle2 className="size-4" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Right: auth card */}
        <div className="mx-auto w-full max-w-md">
          <Card className="border-border/70 bg-card/80 backdrop-blur-xl">
            <CardHeader className="space-y-3">
              <div className="lg:hidden">
                <Logo />
              </div>
              <Tabs
                value={mode}
                onValueChange={(v) => {
                  setMode(v as "login" | "signup");
                  setError(null);
                }}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login" className="gap-1.5">
                    <LogIn className="size-4" />
                    Sign in
                  </TabsTrigger>
                  <TabsTrigger value="signup" className="gap-1.5">
                    <UserPlus className="size-4" />
                    Create account
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login" className="mt-4">
                  <CardTitle className="text-xl">Welcome back</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Sign in to continue to your library.
                  </p>
                </TabsContent>
                <TabsContent value="signup" className="mt-4">
                  <CardTitle className="text-xl">Join Noctra</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Create a free reader account in seconds.
                  </p>
                </TabsContent>
              </Tabs>
            </CardHeader>

            <CardContent>
              <form onSubmit={submit} className="space-y-4">
                {mode === "signup" && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="name">Display name</Label>
                    <div className="relative">
                      <UserIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="Your name"
                        className="pl-9"
                        autoComplete="name"
                        required
                        minLength={2}
                        aria-required="true"
                      />
                    </div>
                  </div>
                )}

                <div className="grid gap-1.5">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="you@example.com"
                        className="pl-9"
                        autoComplete="email"
                        required
                      />
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPw ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder={
                        mode === "signup" ? "At least 6 characters" : "••••••••"
                      }
                      className="pl-9 pr-10"
                      autoComplete={
                        mode === "signup" ? "new-password" : "current-password"
                      }
                      // Only signup enforces the minimum — legacy accounts may
                      // have shorter passwords and must still be able to log in.
                      minLength={mode === "signup" ? 6 : undefined}
                      required
                      aria-required="true"
                      aria-describedby={
                        mode === "signup" ? "password-hint" : undefined
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      {showPw ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {mode === "signup" && (
                    <p id="password-hint" className="text-xs text-muted-foreground">
                      Use at least 6 characters. A longer passphrase is safer.
                    </p>
                  )}
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full glow-crimson"
                  disabled={busy}
                >
                  {busy ? (
                    <>
                      <span className="size-4 animate-spin rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground" />
                      Please wait…
                    </>
                  ) : mode === "login" ? (
                    <>
                      <LogIn className="size-4" />
                      Sign in
                    </>
                  ) : (
                    <>
                      <UserPlus className="size-4" />
                      Create account
                    </>
                  )}
                </Button>
              </form>

              {/* Demo accounts — rendered only when the server says demo
                  mode is active; hidden entirely in production deployments. */}
              {demoAccounts.length > 0 && (
              <div className="mt-6 rounded-lg border border-dashed border-border bg-muted/30 p-3">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Sparkles className="size-3.5 text-primary" />
                  Demo accounts (click to fill)
                </div>
                <div className="grid gap-2">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => fillDemo(acc)}
                      className={cn(
                        "flex items-center gap-3 rounded-md border border-border/70 bg-background/60 px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-accent/40",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex size-8 shrink-0 items-center justify-center rounded-md",
                          acc.role === "owner"
                            ? "bg-warning/15 text-warning"
                            : "bg-primary/15 text-primary",
                        )}
                      >
                        {acc.role === "owner" ? (
                          <Crown className="size-4" />
                        ) : (
                          <Shield className="size-4" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {acc.label}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {acc.email} · {acc.password}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
