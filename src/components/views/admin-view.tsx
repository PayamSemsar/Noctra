"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  Megaphone,
  Crown,
  ShieldAlert,
  Plus,
  Trash2,
  Eye,
  Ban,
  CheckCircle2,
  Search,
  DollarSign,
  TrendingUp,
  FileText,
  Lock,
  Upload,
  X,
  Pencil,
  ToggleLeft,
  ToggleRight,
  LogOut,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/site/confirm-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useApp } from "@/lib/store"
import { useNav } from "@/lib/nav";
import {
  GENRES,
  KIND_LABEL,
  formatViews,
} from "@/lib/mock-data";
import type { BannerAd, ContentKind, Manga, MangaStatus, Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export type Section = "overview" | "manga" | "chapters" | "users" | "ads";

const SECTIONS: {
  id: Section;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "manga", label: "Manga & Chapters", icon: BookOpen },
  { id: "users", label: "Users", icon: Users },
  { id: "ads", label: "Advertisements", icon: Megaphone },
];

const KINDS: ContentKind[] = ["manga", "manhwa", "manhua", "comic"];
const STATUSES: MangaStatus[] = ["ongoing", "completed", "hiatus"];
const ROLES: Role[] = ["admin", "owner", "user"];
const PLACEMENTS: BannerAd["placement"][] = ["leaderboard", "inline", "reader"];

export function AdminView({ section = "overview" }: { section?: Section }) {
  const { navigate } = useNav();
  const authUser = useApp((s) => s.authUser);
  const logout = useApp((s) => s.logout);

  // Gate: only admin/owner may view the panel.
  if (!authUser || (authUser.role !== "admin" && authUser.role !== "owner")) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:py-28">
        <div className="mx-auto inline-flex size-16 items-center justify-center rounded-2xl bg-destructive/15 text-destructive ring-1 ring-destructive/30">
          <ShieldAlert className="size-8" />
        </div>
        <h1 className="mt-5 text-2xl font-bold sm:text-3xl">
          Admin access required
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          This control panel is restricted to site administrators. Sign in with
          an admin account to manage the catalog, users and ads.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button
            size="lg"
            className="glow-crimson"
            onClick={() => navigate({ name: "auth", mode: "login" })}
          >
            Sign in as admin
          </Button>
          <Button variant="outline" onClick={() => navigate({ name: "home" })}>
            Back to home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Admin control panel
            </h1>
            <Badge className="bg-warning/20 text-warning">
              <Crown className="size-3" />
              {authUser.role}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the full Noctra catalog, users and advertisements.
          </p>
        </div>
        <Button variant="outline" onClick={logout}>
          <LogOut className="size-4" />
          Sign out
        </Button>
      </div>

      {/* Section switcher */}
      <Tabs
        value={section}
        onValueChange={(v) => navigate({ name: "admin", section: v as Section })}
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
        {section === "overview" && <OverviewSection />}
        {section === "manga" && <MangaSection />}
        {section === "chapters" && <ChaptersSection />}
        {section === "users" && <UsersSection />}
        {section === "ads" && <AdsSection />}
      </div>
    </div>
  );
}

/* ----------------------------- Overview ---------------------------------- */

function OverviewSection() {
  const manga = useApp((s) => s.manga);
  const users = useApp((s) => s.users);
  const ads = useApp((s) => s.ads);
  const { navigate } = useNav();

  const totalChapters = manga.reduce((n, m) => n + m.chapters.length, 0);
  const totalViews = manga.reduce((n, m) => n + m.views, 0);
  const adChapters = manga.reduce(
    (n, m) => n + m.chapters.filter((c) => c.adGate).length,
    0,
  );
  const activeReaders = users.filter(
    (u) => u.role === "user" && u.status === "active",
  ).length;
  const activeAds = ads.filter((a) => a.active).length;
  const adImpressions = ads.reduce((n, a) => n + a.impressions, 0);
  const adClicks = ads.reduce((n, a) => n + a.clicks, 0);
  const ctr = adImpressions > 0 ? ((adClicks / adImpressions) * 100).toFixed(2) : "0";

  const recentManga = [...manga]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    )
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Stat icon={<BookOpen className="size-5" />} label="Total series" value={`${manga.length}`} tone="primary" />
        <Stat icon={<FileText className="size-5" />} label="Total chapters" value={`${totalChapters}`} tone="default" />
        <Stat icon={<Eye className="size-5" />} label="Total views" value={formatViews(totalViews)} tone="default" />
        <Stat icon={<DollarSign className="size-5" />} label="Ad-gated chapters" value={`${adChapters}`} tone="amber" />
        <Stat icon={<Users className="size-5" />} label="Active readers" value={`${activeReaders}`} tone="default" />
        <Stat icon={<Megaphone className="size-5" />} label="Active ads" value={`${activeAds}/${ads.length}`} tone="default" />
        <Stat icon={<TrendingUp className="size-5" />} label="Ad impressions" value={formatViews(adImpressions)} tone="default" />
        <Stat icon={<TrendingUp className="size-5" />} label="Ad CTR" value={`${ctr}%`} tone="primary" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="size-4 text-primary" />
              Recently updated series
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentManga.map((m) => (
              <div
                key={m.id}
                className="flex items-center gap-3 rounded-md border border-border/60 p-2"
              >
                <img
                  src={m.cover}
                  alt=""
                  className="aspect-[2/3] w-8 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{m.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {m.chapters.length} chapters · {formatViews(m.views)} views
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    navigate({ name: "detail", mangaId: m.id })
                  }
                >
                  Open
                  <ExternalLink className="size-3.5" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="size-4 text-primary" />
              Ad performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {ads.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 rounded-md border border-border/60 p-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{a.title}</span>
                    <Badge
                      variant="outline"
                      className={
                        a.active
                          ? "border-success/40 text-success"
                          : "text-muted-foreground"
                      }
                    >
                      {a.active ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatViews(a.impressions)} impressions · {formatViews(a.clicks)} clicks
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    navigate({ name: "admin", section: "ads" })
                  }
                >
                  Manage
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------ Manga ------------------------------------ */

function MangaSection() {
  const manga = useApp((s) => s.manga);
  const addManga = useApp((s) => s.addManga);
  const deleteManga = useApp((s) => s.deleteManga);
  const { navigate } = useNav();

  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);

  const filtered = manga.filter(
    (m) =>
      m.title.toLowerCase().includes(query.toLowerCase()) ||
      m.author.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search series…"
            className="h-9 pl-9"
          />
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          {showForm ? (
            <>
              <X className="size-4" /> Close form
            </>
          ) : (
            <>
              <Upload className="size-4" /> Upload new series
            </>
          )}
        </Button>
      </div>

      {showForm && <MangaUploadForm onDone={() => setShowForm(false)} />}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Catalog ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Series</TableHead>
                  <TableHead className="hidden sm:table-cell">Type</TableHead>
                  <TableHead className="hidden md:table-cell">Chapters</TableHead>
                  <TableHead className="hidden md:table-cell">Views</TableHead>
                  <TableHead className="hidden lg:table-cell">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <img
                          src={m.cover}
                          alt=""
                          className="aspect-[2/3] w-8 rounded object-cover"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-medium">{m.title}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            {m.author}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge variant="outline">{KIND_LABEL[m.kind]}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {m.chapters.length}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {formatViews(m.views)}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <Badge
                        variant="outline"
                        className={cn(
                          m.status === "ongoing" && "border-success/40 text-success",
                          m.status === "completed" && "border-info/40 text-info",
                          m.status === "hiatus" && "border-warning/40 text-warning",
                        )}
                      >
                        {m.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label="Add chapter"
                          onClick={() => navigate({ name: "admin", section: "chapters" })}
                        >
                          <Plus className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label="Open series"
                          onClick={() => navigate({ name: "detail", mangaId: m.id })}
                        >
                          <Eye className="size-4" />
                        </Button>
                        <ConfirmButton
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              aria-label="Delete series"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          }
                          title={`Delete "${m.title}"?`}
                          description="This permanently removes the series and all of its chapters from the catalog. This action cannot be undone."
                          onConfirm={() => {
                            deleteManga(m.id);
                            toast.success(`"${m.title}" removed from catalog.`);
                          }}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MangaUploadForm({ onDone }: { onDone: () => void }) {
  const addManga = useApp((s) => s.addManga);

  const [title, setTitle] = useState("");
  const [altTitle, setAltTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [kind, setKind] = useState<ContentKind>("manga");
  const [status, setStatus] = useState<MangaStatus>("ongoing");
  const [year, setYear] = useState(new Date().getFullYear());
  const [description, setDescription] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [cover, setCover] = useState("");
  const [featured, setFeatured] = useState(false);
  const [trending, setTrending] = useState(false);
  const [adGateFirst, setAdGateFirst] = useState(false);

  const toggleGenre = (id: string) =>
    setGenres((g) =>
      g.includes(id) ? g.filter((x) => x !== id) : [...g, id],
    );

  const canSubmit =
    title.trim() && author.trim() && description.trim() && genres.length > 0;

  const submit = () => {
    if (!canSubmit) {
      toast.error("Please fill in all required fields.");
      return;
    }
    const id = `mu-${Date.now()}`;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const manga: Manga = {
      id,
      slug,
      title: title.trim(),
      altTitles: altTitle.trim() ? [altTitle.trim()] : undefined,
      cover: cover || "/covers/manga-1.png",
      kind,
      status,
      author: author.trim(),
      year: Number(year) || new Date().getFullYear(),
      rating: 0,
      follows: 0,
      views: 0,
      description: description.trim(),
      genres,
      chapters: [
        {
          id: `${id}-ch1`,
          mangaId: id,
          number: 1,
          title: "Chapter 1",
          pages: [],
          publishedAt: new Date().toISOString(),
          adGate: adGateFirst,
          views: 0,
        },
      ],
      featured,
      trending,
      updatedAt: new Date().toISOString(),
    };
    addManga(manga);
    toast.success(`"${manga.title}" published to the catalog.`);
    onDone();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Upload className="size-4 text-primary" />
          New series
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label>Title *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Series title" />
          </div>
          <div className="grid gap-1.5">
            <Label>Alternative title</Label>
            <Input value={altTitle} onChange={(e) => setAltTitle(e.target.value)} placeholder="Romanized / original" />
          </div>
          <div className="grid gap-1.5">
            <Label>Author *</Label>
            <Input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author or studio" />
          </div>
          <div className="grid gap-1.5">
            <Label>Release year</Label>
            <Input
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>
          <div className="grid gap-1.5">
            <Label>Content type</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as ContentKind)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {KINDS.map((k) => (
                  <SelectItem key={k} value={k}>{KIND_LABEL[k]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as MangaStatus)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label>Cover URL</Label>
          <Input
            value={cover}
            onChange={(e) => setCover(e.target.value)}
            placeholder="/covers/your-cover.png (leave empty for default)"
          />
        </div>

        <div className="grid gap-1.5">
          <Label>Synopsis *</Label>
          <Textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="A short hook and premise…"
          />
        </div>

        <div className="grid gap-1.5">
          <Label>Genres *</Label>
          <div className="flex flex-wrap gap-1.5">
            {GENRES.map((g) => (
              <Badge
                key={g.id}
                asChild
                variant={genres.includes(g.id) ? "default" : "outline"}
                className="px-3 py-1"
              >
                <button type="button" onClick={() => toggleGenre(g.id)} aria-pressed={genres.includes(g.id)}>
                  {g.name}
                </button>
              </Badge>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <ToggleRow
            label="Featured"
            desc="Show in hero carousel"
            checked={featured}
            onChange={setFeatured}
          />
          <ToggleRow
            label="Trending"
            desc="Badged as Hot"
            checked={trending}
            onChange={setTrending}
          />
          <ToggleRow
            label="Gate ch.1"
            desc="Ad-gate the first chapter"
            checked={adGateFirst}
            onChange={setAdGateFirst}
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
          <Button variant="ghost" onClick={onDone}>Cancel</Button>
          <Button onClick={submit} disabled={!canSubmit} className="glow-crimson">
            <Upload className="size-4" /> Publish series
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-card/40 p-3">
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

/* ---------------------------- Chapters ----------------------------------- */

function ChaptersSection() {
  const manga = useApp((s) => s.manga);
  const addChapter = useApp((s) => s.addChapter);
  const deleteChapter = useApp((s) => s.deleteChapter);
  const { navigate } = useNav();

  const [selectedId, setSelectedId] = useState<string>(manga[0]?.id ?? "");
  const [newNum, setNewNum] = useState<number>(1);
  const [newTitle, setNewTitle] = useState("");
  const [newAdGate, setNewAdGate] = useState(true);

  const selected = manga.find((m) => m.id === selectedId) ?? manga[0];

  if (!selected) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No series in the catalog yet. Upload one from the Manga tab first.
        </CardContent>
      </Card>
    );
  }

  const chapters = [...selected.chapters].sort((a, b) => a.number - b.number);

  const onAdd = () => {
    if (newNum < 1) {
      toast.error("Chapter number must be at least 1.");
      return;
    }
    if (chapters.some((c) => c.number === newNum)) {
      toast.error(`Chapter ${newNum} already exists for this series.`);
      return;
    }
    addChapter(selected.id, newNum, newTitle, newAdGate);
    toast.success(`Chapter ${newNum} added to "${selected.title}".`);
    setNewNum((n) => n + 1);
    setNewTitle("");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Manage chapters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="grid gap-1.5">
              <Label>Series</Label>
              <Select value={selected.id} onValueChange={setSelectedId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {manga.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              className="self-end"
              onClick={() => navigate({ name: "detail", mangaId: selected.id })}
            >
              <Eye className="size-4" /> View series
            </Button>
          </div>

          {/* Add chapter form */}
          <div className="grid gap-3 rounded-lg border border-border/70 bg-muted/30 p-3 sm:grid-cols-[80px_1fr_auto_auto] sm:items-end">
            <div className="grid gap-1.5">
              <Label htmlFor="ch-num">Number</Label>
              <Input
                id="ch-num"
                type="number"
                min={1}
                value={newNum}
                onChange={(e) => setNewNum(Number(e.target.value))}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ch-title">Title</Label>
              <Input
                id="ch-title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Chapter title (optional)"
              />
            </div>
            <div className="flex items-center gap-2 rounded-md border border-border/70 bg-background/60 px-3 py-2">
              <Switch
                checked={newAdGate}
                onCheckedChange={setNewAdGate}
                id="ad-gate"
                aria-label="Ad-gate this chapter"
              />
              <Label htmlFor="ad-gate" className="cursor-pointer text-sm">
                <Lock className="mr-1 inline size-3.5 text-warning" />
                Ad-gate
              </Label>
            </div>
            <Button onClick={onAdd} className="sm:self-end">
              <Plus className="size-4" /> Add
            </Button>
          </div>

          {/* Chapter list */}
          <div className="overflow-hidden rounded-lg border border-border/70">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">#</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead className="hidden sm:table-cell">Gate</TableHead>
                  <TableHead className="hidden md:table-cell">Views</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {chapters.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono">{c.number}</TableCell>
                    <TableCell className="font-medium">{c.title}</TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {c.adGate ? (
                        <Badge variant="outline" className="text-warning">
                          <Lock className="size-2.5" /> Ad
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-success/40 text-success">
                          Free
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {formatViews(c.views)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label="Read chapter"
                          onClick={() =>
                            navigate({
                              name: "reader",
                              mangaId: selected.id,
                              chapterId: c.id,
                            })
                          }
                        >
                          <Eye className="size-4" />
                        </Button>
                        <ConfirmButton
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              aria-label="Delete chapter"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          }
                          title={`Delete Chapter ${c.number}?`}
                          description="This permanently removes the chapter and its pages from the series. This action cannot be undone."
                          onConfirm={() => {
                            deleteChapter(selected.id, c.id);
                            toast.success(`Chapter ${c.number} deleted.`);
                          }}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ------------------------------ Users ------------------------------------ */

function UsersSection() {
  const users = useApp((s) => s.users);
  const setUserStatus = useApp((s) => s.setUserStatus);
  const setUserRole = useApp((s) => s.setUserRole);
  const deleteUser = useApp((s) => s.deleteUser);
  const authUser = useApp((s) => s.authUser);

  const [query, setQuery] = useState("");
  const filtered = users.filter(
    (u) =>
      u.name.toLowerCase().includes(query.toLowerCase()) ||
      u.email.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">Users ({filtered.length})</CardTitle>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search users…"
            className="h-9 pl-9"
          />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead className="hidden sm:table-cell">Role</TableHead>
                <TableHead className="hidden md:table-cell">Bookmarks</TableHead>
                <TableHead className="hidden md:table-cell">Reads</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((u) => {
                const isSelf = u.id === authUser?.id;
                return (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                          {u.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-medium">
                            {u.name}
                            {isSelf && (
                              <span className="ml-2 text-xs text-muted-foreground">(you)</span>
                            )}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {u.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Select
                        value={u.role}
                        onValueChange={(v) => setUserRole(u.id, v as Role)}
                        disabled={isSelf}
                      >
                        <SelectTrigger className="h-8 w-[110px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLES.map((r) => (
                            <SelectItem key={r} value={r}>
                              {r.charAt(0).toUpperCase() + r.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{u.bookmarksCount}</TableCell>
                    <TableCell className="hidden md:table-cell">{u.readsCount}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          u.status === "active" && "border-success/40 text-success",
                          u.status === "banned" && "border-destructive/50 text-destructive",
                        )}
                      >
                        {u.status === "active" ? (
                          <CheckCircle2 className="size-2.5" />
                        ) : (
                          <Ban className="size-2.5" />
                        )}
                        {u.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isSelf}
                          onClick={() => {
                            const next = u.status === "active" ? "banned" : "active";
                            setUserStatus(u.id, next);
                            toast.success(
                              next === "banned"
                                ? `${u.name} has been banned.`
                                : `${u.name} has been reinstated.`,
                            );
                          }}
                        >
                          {u.status === "active" ? (
                            <>
                              <Ban className="size-4" /> Ban
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="size-4" /> Unban
                            </>
                          )}
                        </Button>
                        <ConfirmButton
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              disabled={isSelf}
                              aria-label="Delete user"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          }
                          title={`Delete ${u.name}?`}
                          description="This permanently removes the user account, their bookmarks and reading history. This action cannot be undone."
                          onConfirm={() => {
                            deleteUser(u.id);
                            toast.success(`${u.name} removed.`);
                          }}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------- Ads ------------------------------------- */

function AdsSection() {
  const ads = useApp((s) => s.ads);
  const toggleAd = useApp((s) => s.toggleAd);
  const deleteAd = useApp((s) => s.deleteAd);
  const upsertAd = useApp((s) => s.upsertAd);

  const [editing, setEditing] = useState<BannerAd | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Toggle, edit and remove the banner ads shown across the site.
        </p>
        <Button
          onClick={() =>
            setEditing({
              id: `b-${Date.now()}`,
              title: "",
              subtitle: "",
              href: "#",
              cta: "Learn more",
              accent: "from-destructive/30 via-destructive/10 to-transparent",
              active: true,
              placement: "inline",
              impressions: 0,
              clicks: 0,
            })
          }
        >
          <Plus className="size-4" /> New ad
        </Button>
      </div>

      <div className="grid gap-3">
        {ads.map((a) => (
          <Card key={a.id} className="py-4">
            <CardContent className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-medium">{a.title || "Untitled ad"}</span>
                  <Badge variant="outline" className="capitalize">{a.placement}</Badge>
                  <Badge
                    variant="outline"
                    className={
                      a.active
                        ? "border-success/40 text-success"
                        : "text-muted-foreground"
                    }
                  >
                    {a.active ? "Active" : "Paused"}
                  </Badge>
                </div>
                <div className="mt-0.5 truncate text-sm text-muted-foreground">
                  {a.subtitle}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {formatViews(a.impressions)} impressions · {formatViews(a.clicks)} clicks ·{" "}
                  CTR{" "}
                  {a.impressions > 0
                    ? `${((a.clicks / a.impressions) * 100).toFixed(1)}%`
                    : "—"}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleAd(a.id)}
                >
                  {a.active ? (
                    <>
                      <ToggleRight className="size-4 text-success" /> Active
                    </>
                  ) : (
                    <>
                      <ToggleLeft className="size-4" /> Paused
                    </>
                  )}
                </Button>
                <Button variant="ghost" size="icon" className="size-8" aria-label="Edit ad" onClick={() => setEditing(a)}>
                  <Pencil className="size-4" />
                </Button>
                <ConfirmButton
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-destructive"
                      aria-label="Delete ad"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  }
                  title={`Delete "${a.title}"?`}
                  description="This permanently removes the ad and its statistics. This action cannot be undone."
                  onConfirm={() => {
                    deleteAd(a.id);
                    toast.success("Ad removed.");
                  }}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {editing && (
        <AdEditor
          ad={editing}
          onClose={() => setEditing(null)}
          onSave={(ad) => {
            upsertAd(ad);
            setEditing(null);
            toast.success("Ad saved.");
          }}
        />
      )}
    </div>
  );
}

function AdEditor({
  ad,
  onSave,
  onClose,
}: {
  ad: BannerAd;
  onSave: (ad: BannerAd) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<BannerAd>(ad);

  const accents = [
    "from-destructive/30 via-destructive/10 to-transparent",
    "from-warning/30 via-warning/10 to-transparent",
    "from-fuchsia-600/30 via-fuchsia-500/10 to-transparent",
    "from-success/30 via-success/10 to-transparent",
    "from-info/30 via-info/10 to-transparent",
  ];

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">
          {ad.title ? "Edit ad" : "New ad"}
        </CardTitle>
        <Button variant="ghost" size="icon" className="size-8" onClick={onClose}>
          <X className="size-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label>Title</Label>
            <Input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="Ad headline"
            />
          </div>
          <div className="grid gap-1.5">
            <Label>CTA label</Label>
            <Input
              value={draft.cta}
              onChange={(e) => setDraft({ ...draft, cta: e.target.value })}
              placeholder="Click here"
            />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label>Subtitle</Label>
          <Input
            value={draft.subtitle}
            onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
            placeholder="Supporting copy"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label>Destination URL</Label>
            <Input
              value={draft.href}
              onChange={(e) => setDraft({ ...draft, href: e.target.value })}
              placeholder="https://…"
            />
          </div>
          <div className="grid gap-1.5">
            <Label>Placement</Label>
            <Select
              value={draft.placement}
              onValueChange={(v) => setDraft({ ...draft, placement: v as BannerAd["placement"] })}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PLACEMENTS.map((p) => (
                  <SelectItem key={p} value={p} className="capitalize">
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label>Accent color</Label>
          <div className="flex flex-wrap gap-2">
            {accents.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setDraft({ ...draft, accent: c })}
                className={cn(
                  "h-9 w-16 rounded-md bg-gradient-to-r ring-2 ring-offset-2 ring-offset-background",
                  c,
                  draft.accent === c ? "ring-primary" : "ring-transparent",
                )}
                aria-label="Select accent"
              />
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border/70 bg-card/40 p-3">
          <div>
            <div className="text-sm font-medium">Active</div>
            <div className="text-xs text-muted-foreground">
              Paused ads are hidden from the site.
            </div>
          </div>
          <Switch
            checked={draft.active}
            onCheckedChange={(v) => setDraft({ ...draft, active: v })}
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-border/70 pt-4">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            onClick={() => onSave(draft)}
            disabled={!draft.title.trim()}
          >
            Save ad
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/* ------------------------------ Helpers ---------------------------------- */

function Stat({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "primary" | "default" | "amber";
}) {
  return (
    <Card className="py-4">
      <CardContent className="flex items-center gap-3 px-4">
        <span
          className={cn(
            "inline-flex size-10 shrink-0 items-center justify-center rounded-lg",
            tone === "primary" && "bg-primary/15 text-primary ring-1 ring-primary/20",
            tone === "default" && "bg-muted text-foreground",
            tone === "amber" && "bg-warning/15 text-warning ring-1 ring-warning/20",
          )}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <div className="text-lg font-bold leading-none">{value}</div>
          <div className="mt-1 truncate text-xs text-muted-foreground">{label}</div>
        </div>
      </CardContent>
    </Card>
  );
}

