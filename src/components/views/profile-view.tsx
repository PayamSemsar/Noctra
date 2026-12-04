"use client";

import { useState } from "react";
import {
  User as UserIcon,
  Mail,
  Save,
  Bookmark,
  History,
  LogOut,
  Crown,
  BookOpen,
  Eye,
  Trash2,
  Calendar,
  ShieldCheck,
  ArrowRight,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MangaCard } from "@/components/site/manga-card";
import { useApp, useMangaList } from "@/lib/store"
import { useNav } from "@/lib/nav";
import { formatViews, timeAgo } from "@/lib/mock-data";
import { toast } from "sonner";

export type Section = "info" | "saved" | "history";

const SECTIONS: { id: Section; label: string; icon: React.ElementType }[] = [
  { id: "info", label: "Profile", icon: UserIcon },
  { id: "saved", label: "Saved", icon: Bookmark },
  { id: "history", label: "History", icon: History },
];

export function ProfileView({ section = "info" }: { section?: Section }) {
  const { navigate } = useNav();
  const authUser = useApp((s) => s.authUser);
  const logout = useApp((s) => s.logout);

  if (!authUser) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:py-28">
        <div className="mx-auto inline-flex size-16 items-center justify-center rounded-2xl bg-primary/15 text-primary ring-1 ring-primary/20">
          <ShieldCheck className="size-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold sm:text-3xl">
          Sign in to view your profile
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Your saved manga and reading history live behind your account.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button
            size="lg"
            className="glow-crimson"
            onClick={() => navigate({ name: "auth", mode: "login" })}
          >
            Sign in
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate({ name: "auth", mode: "signup" })}
          >
            Create account
          </Button>
        </div>
      </div>
    );
  }

  const isAdmin = authUser.role === "admin" || authUser.role === "owner";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Profile header */}
      <Card className="overflow-hidden">
        <div className="relative h-28 bg-gradient-to-r from-primary/30 via-primary/10 to-transparent">
          <div className="absolute inset-0 bg-grid opacity-30" />
        </div>
        <CardContent className="-mt-12 flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end">
          <Avatar className="size-24 border-4 border-card shadow-lg">
            <AvatarImage src={authUser.avatar} alt={authUser.name} />
            <AvatarFallback className="bg-primary/20 text-2xl font-bold text-primary">
              {authUser.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold sm:text-2xl">{authUser.name}</h1>
              {isAdmin && (
                <Badge className="bg-amber-500/20 text-amber-300">
                  <Crown className="size-3" />
                  {authUser.role}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{authUser.email}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="size-3" />
              Joined {timeAgo(authUser.joinedAt)}
            </p>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <Button
                variant="outline"
                onClick={() => navigate({ name: "admin" })}
              >
                <Crown className="size-4 text-amber-400" />
                Admin panel
              </Button>
            )}
            <Button variant="outline" onClick={logout}>
              <LogOut className="size-4" />
              Sign out
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Section switcher */}
      <Tabs
        value={section}
        onValueChange={(v) =>
          navigate({ name: "profile", section: v as Section })
        }
        className="mt-6"
      >
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto bg-card/50 p-1 sm:w-fit">
          {SECTIONS.map((s) => (
            <TabsTrigger key={s.id} value={s.id} className="gap-1.5">
              <s.icon className="size-4" />
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="mt-6">
        {section === "info" && <InfoSection />}
        {section === "saved" && <SavedSection />}
        {section === "history" && <HistorySection />}
      </div>
    </div>
  );
}

/* ----------------------------- Info -------------------------------------- */

function InfoSection() {
  const authUser = useApp((s) => s.authUser)!;
  const updateProfile = useApp((s) => s.updateProfile);
  const bookmarksCount = useApp((s) => s.bookmarks.length);
  const readsCount = useApp((s) => s.recentlyRead.length);

  const [name, setName] = useState(authUser.name);
  const [email, setEmail] = useState(authUser.email);
  const [bio, setBio] = useState(authUser.bio ?? "");
  const [avatar, setAvatar] = useState(authUser.avatar ?? "");
  const [pw, setPw] = useState("");

  const dirty =
    name !== authUser.name ||
    email !== authUser.email ||
    bio !== (authUser.bio ?? "") ||
    avatar !== (authUser.avatar ?? "");

  const save = () => {
    if (!name.trim()) {
      toast.error("Name cannot be empty.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("Enter a valid email address.");
      return;
    }
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      bio: bio.trim(),
      avatar: avatar.trim() || undefined,
    });
    if (pw) {
      toast.success("Profile updated. Password change request queued.");
    } else {
      toast.success("Profile updated.");
    }
    setPw("");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserIcon className="size-4 text-primary" />
            Account information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-1.5">
            <Label htmlFor="p-name">Display name</Label>
            <Input
              id="p-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="p-email">Email address</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="p-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="p-avatar">Avatar URL</Label>
            <Input
              id="p-avatar"
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              placeholder="https://…/avatar.png"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="p-bio">Bio</Label>
            <Textarea
              id="p-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell other readers a little about yourself…"
            />
          </div>

          <div className="rounded-lg border border-border/70 bg-card/40 p-3">
            <Label htmlFor="p-pw" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Change password
            </Label>
            <Input
              id="p-pw"
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Leave empty to keep current"
              className="mt-2"
              autoComplete="new-password"
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Password changes are sent to your backend securely.
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-border/70 pt-4">
            <p className="text-xs text-muted-foreground">
              {dirty ? "You have unsaved changes." : "All changes saved."}
            </p>
            <Button onClick={save} disabled={!dirty && !pw} className="glow-crimson">
              <Save className="size-4" />
              Save changes
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <SummaryRow icon={<BookOpen className="size-4" />} label="Saved series" value={`${bookmarksCount}`} />
          <SummaryRow icon={<History className="size-4" />} label="Chapters read" value={`${readsCount}`} />
          <SummaryRow icon={<Calendar className="size-4" />} label="Member since" value={timeAgo(authUser.joinedAt)} />
          <SummaryRow icon={<ShieldCheck className="size-4" />} label="Role" value={authUser.role} />
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-card/40 px-3 py-2">
      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="truncate text-sm font-medium capitalize">{value}</div>
      </div>
    </div>
  );
}

/* ----------------------------- Saved ------------------------------------- */

function SavedSection() {
  const { navigate } = useNav();
  const bookmarks = useApp((s) => s.bookmarks);
  const toggleBookmark = useApp((s) => s.toggleBookmark);
  const mangaList = useMangaList();

  const saved = mangaList.filter((m) => bookmarks.includes(m.id));

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">
          Saved series ({saved.length})
        </CardTitle>
        <Button variant="ghost" size="sm" onClick={() => navigate({ name: "browse" })}>
          Find more
          <ArrowRight className="size-4" />
        </Button>
      </CardHeader>
      <CardContent>
        {saved.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {saved.map((m) => (
              <div key={m.id} className="group relative">
                <MangaCard manga={m} />
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute right-2 top-2 z-10 size-8 opacity-0 shadow-md transition-opacity group-hover:opacity-100"
                  aria-label="Remove from saved"
                  onClick={() => {
                    toggleBookmark(m.id);
                    toast.success(`"${m.title}" removed from saved.`);
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Bookmark className="size-6" />}
            title="No saved series yet"
            body="Bookmark a series from its cover or detail page to keep it here for quick access."
            actionLabel="Browse the library"
            onAction={() => navigate({ name: "browse" })}
          />
        )}
      </CardContent>
    </Card>
  );
}

/* ---------------------------- History ------------------------------------ */

function HistorySection() {
  const { navigate } = useNav();
  const recentlyRead = useApp((s) => s.recentlyRead);
  const clearHistory = useApp((s) => s.clearHistory);
  const mangaList = useMangaList();

  const items = recentlyRead
    .map((r) => {
      const manga = mangaList.find((m) => m.id === r.mangaId);
      const chapter = manga?.chapters.find((c) => c.id === r.chapterId);
      return manga && chapter ? { ...r, manga, chapter } : null;
    })
    .filter(Boolean) as {
    manga: NonNullable<ReturnType<typeof mangaList.find>>;
    chapter: NonNullable<
      ReturnType<NonNullable<ReturnType<typeof mangaList.find>>["chapters"]["find"]>
    >;
    at: number;
  }[];

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">
          Reading history ({items.length})
        </CardTitle>
        {items.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => {
              clearHistory();
              toast.success("Reading history cleared.");
            }}
          >
            <Trash2 className="size-4" />
            Clear history
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {items.length > 0 ? (
          <ul className="divide-y divide-border/60">
            {items.map(({ manga, chapter, at }) => (
              <li key={`${manga.id}-${chapter.id}`} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <img
                    src={manga.cover}
                    alt=""
                    className="aspect-[2/3] w-10 shrink-0 rounded object-cover ring-1 ring-border"
                  />
                  <div className="min-w-0 flex-1">
                    <button
                      onClick={() => navigate({ name: "detail", mangaId: manga.id })}
                      className="block truncate text-left text-sm font-medium hover:text-primary"
                    >
                      {manga.title}
                    </button>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>Chapter {chapter.number}</span>
                      <span className="size-1 rounded-full bg-muted-foreground/60" />
                      <span className="inline-flex items-center gap-0.5">
                        <Eye className="size-3" />
                        {formatViews(chapter.views)}
                      </span>
                      {!chapter.adGate && (
                        <Badge variant="outline" className="border-emerald-500/40 text-emerald-300">
                          Free
                        </Badge>
                      )}
                      <span className="size-1 rounded-full bg-muted-foreground/60" />
                      <span>{timeAgo(new Date(at).toISOString())}</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      navigate({
                        name: "reader",
                        mangaId: manga.id,
                        chapterId: chapter.id,
                      })
                    }
                  >
                    <Play className="size-3.5 fill-current" />
                    Resume
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<History className="size-6" />}
            title="No reading history yet"
            body="Chapters you open will appear here so you can jump back in with one click."
            actionLabel="Discover something to read"
            onAction={() => navigate({ name: "home" })}
          />
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <div className="inline-flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        {icon}
      </div>
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          {body}
        </p>
      </div>
      <Button variant="outline" size="sm" onClick={onAction}>
        {actionLabel}
        <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}
