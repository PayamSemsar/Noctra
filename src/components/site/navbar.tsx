"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Search,
  Menu,
  Bookmark,
  LayoutDashboard,
  User as UserIcon,
  Crown,
  Home,
  Compass,
  LogIn,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "./logo";
import { useApp } from "@/lib/store"
import { useNav } from "@/lib/nav";
import { MANGA, GENRES } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import type { ContentKind } from "@/lib/types";

const NAV = [
  { label: "Home", icon: Home, route: { name: "home" as const } },
  { label: "Browse", icon: Compass, route: { name: "browse" as const } },
];

const KINDS: { id: ContentKind; label: string }[] = [
  { id: "manga", label: "Manga" },
  { id: "manhwa", label: "Manhwa" },
  { id: "manhua", label: "Manhua" },
  { id: "comic", label: "Comics" },
];

export function Navbar() {
  const { navigate } = useNav();
  const authUser = useApp((s) => s.authUser);
  const logout = useApp((s) => s.logout);
  const bookmarks = useApp((s) => s.bookmarks);
  const mobileMenuOpen = useApp((s) => s.mobileMenuOpen);
  const setMobileMenuOpen = useApp((s) => s.setMobileMenuOpen);

  const isAdmin = authUser?.role === "admin" || authUser?.role === "owner";

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeKind = searchParams.get("kind");
  const isActive = (name: string) => {
    if (name === "home") return pathname === "/";
    if (name === "browse") return pathname === "/browse";
    return false;
  };

  const [q, setQ] = useState("");
  const [suggestOpen, setSuggestOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Client-only platform detection: useSyncExternalStore keeps SSR output
  // ("Ctrl K") stable and swaps in "⌘K" after hydration on Apple platforms.
  const isMac = useSyncExternalStore(
    () => () => {},
    () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent),
    () => false,
  );

  const suggestions = q
    ? MANGA.filter(
        (m) =>
          m.title.toLowerCase().includes(q.toLowerCase()) ||
          m.altTitles?.some((t) =>
            t.toLowerCase().includes(q.toLowerCase()),
          ),
      ).slice(0, 6)
    : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submitSearch = () => {
    navigate({ name: "browse", query: q });
    setSuggestOpen(false);
  };

  const onPickSuggestion = (id: string) => {
    setQ("");
    setSuggestOpen(false);
    navigate({ name: "detail", mangaId: id });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        {/* Mobile menu trigger */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-0">
            <SheetHeader className="border-b px-5 py-4">
              <SheetTitle asChild>
                <div>
                  <Logo />
                </div>
              </SheetTitle>
            </SheetHeader>
            <div className="flex flex-col gap-1 p-4">
              {NAV.map((item) => (
                <Button
                  key={item.label}
                  variant={isActive(item.route.name) ? "secondary" : "ghost"}
                  className="justify-start"
                  onClick={() => {
                    navigate(item.route);
                    setMobileMenuOpen(false);
                  }}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Button>
              ))}
              <div className="mt-3 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                By type
              </div>
              {KINDS.map((k) => (
                <Button
                  key={k.id}
                  variant="ghost"
                  className="justify-start"
                  onClick={() => {
                    navigate({ name: "browse", kind: k.id });
                    setMobileMenuOpen(false);
                  }}
                >
                  {k.label}
                </Button>
              ))}
              <div className="mt-3 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Top genres
              </div>
              <div className="flex flex-wrap gap-1.5 px-2">
                {GENRES.slice(0, 8).map((g) => (
                  <Badge key={g.id} asChild variant="outline">
                    <button
                      type="button"
                      onClick={() => {
                        navigate({ name: "browse", genre: g.id });
                        setMobileMenuOpen(false);
                      }}
                    >
                      {g.name}
                    </button>
                  </Badge>
                ))}
              </div>

              <div className="mt-4 border-t border-border/70 pt-3">
                {authUser ? (
                  <>
                    <div className="mb-2 flex items-center gap-2 px-2">
                      <Avatar className="size-8 border border-border">
                        <AvatarImage src={authUser.avatar} alt={authUser.name} />
                        <AvatarFallback className="bg-primary/15 text-xs text-primary">
                          {authUser.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">
                          {authUser.name}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {authUser.email}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      className="justify-start"
                      onClick={() => {
                        navigate({ name: "profile", section: "info" });
                        setMobileMenuOpen(false);
                      }}
                    >
                      <UserIcon className="size-4" />
                      My profile
                    </Button>
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        className="justify-start"
                        onClick={() => {
                          navigate({ name: "admin" });
                          setMobileMenuOpen(false);
                        }}
                      >
                        <LayoutDashboard className="size-4" />
                        Admin panel
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      className="justify-start text-destructive"
                      onClick={() => {
                        logout();
                        setMobileMenuOpen(false);
                      }}
                    >
                      <LogOut className="size-4" />
                      Sign out
                    </Button>
                  </>
                ) : (
                  <Button
                    className="w-full glow-crimson"
                    onClick={() => {
                      navigate({ name: "auth", mode: "login" });
                      setMobileMenuOpen(false);
                    }}
                  >
                    <LogIn className="size-4" />
                    Sign in
                  </Button>
                )}
              </div>
            </div>
          </SheetContent>
        </Sheet>

        <button
          onClick={() => navigate({ name: "home" })}
          className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Noctra home"
        >
          <Logo />
        </button>

        {/* Desktop nav */}
        <nav className="ml-2 hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Button
              key={item.label}
              variant={isActive(item.route.name) ? "secondary" : "ghost"}
              size="sm"
              onClick={() => navigate(item.route)}
            >
              <item.icon className="size-4" />
              {item.label}
            </Button>
          ))}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                Genres
                <ChevronDown className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="w-56 max-h-80 overflow-y-auto"
            >
              {GENRES.map((g) => (
                <DropdownMenuItem
                  key={g.id}
                  onClick={() => navigate({ name: "browse", genre: g.id })}
                >
                  {g.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        {/* Search */}
        <div className="relative ml-auto hidden flex-1 max-w-md md:block">
          <div className="group relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={inputRef}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSuggestOpen(e.target.value.length > 0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitSearch();
                if (e.key === "Escape") setSuggestOpen(false);
              }}
              onFocus={() => q && setSuggestOpen(true)}
              onBlur={() => setTimeout(() => setSuggestOpen(false), 150)}
              placeholder="Search titles, authors…"
              className="h-9 pl-9 pr-16"
              aria-label="Search manga"
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 select-none rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground lg:inline">
              {isMac ? "⌘K" : "Ctrl K"}
            </kbd>
          </div>
          {suggestOpen && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-border bg-popover shadow-xl">
              <ul className="max-h-80 overflow-y-auto py-1">
                {suggestions.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onMouseDown={() => onPickSuggestion(m.id)}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent"
                    >
                      <img
                        src={m.cover}
                        alt=""
                        className="size-10 rounded object-cover"
                        loading="lazy"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {m.title}
                        </span>
                        <span className="block truncate text-xs capitalize text-muted-foreground">
                          {m.kind} · {m.author}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right actions */}
        <div className="ml-auto flex items-center gap-1.5 md:ml-2">
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label="Saved series"
            onClick={() => navigate({ name: "profile", section: "saved" })}
            disabled={!authUser}
          >
            <Bookmark className="size-4.5" />
            {authUser && bookmarks.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 inline-flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {bookmarks.length}
              </span>
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Search"
            onClick={() => {
              navigate({ name: "browse" });
            }}
          >
            <Search className="size-5" />
          </Button>

          {authUser ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="size-8 border border-border">
                    <AvatarImage src={authUser.avatar} alt={authUser.name} />
                    <AvatarFallback className="bg-primary/15 text-primary">
                      {authUser.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">{authUser.name}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {authUser.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() =>
                    navigate({ name: "profile", section: "info" })
                  }
                >
                  <UserIcon className="size-4" />
                  My profile
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    navigate({ name: "profile", section: "saved" })
                  }
                >
                  <Bookmark className="size-4" />
                  Saved series
                  {bookmarks.length > 0 && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      {bookmarks.length}
                    </span>
                  )}
                </DropdownMenuItem>
                {isAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => navigate({ name: "admin" })}
                    >
                      <LayoutDashboard className="size-4" />
                      Admin panel
                      {authUser.role === "owner" && (
                        <Crown className="ml-auto size-3.5 text-warning" />
                      )}
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={logout}
                >
                  <LogOut className="size-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              size="sm"
              className="glow-crimson"
              onClick={() => navigate({ name: "auth", mode: "login" })}
            >
              <LogIn className="size-4" />
              Sign in
            </Button>
          )}
        </div>
      </div>

      {/* Mobile search bar */}
      <div className="border-t border-border/60 px-4 py-2 md:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitSearch();
            }}
            placeholder="Search manga, manhwa…"
            className="h-9 pl-9"
            aria-label="Search manga"
          />
        </div>
      </div>

      {/* Type strip (desktop) */}
      <div className="hidden border-t border-border/60 lg:block">
        <div className="mx-auto flex max-w-7xl items-center gap-1 px-6 lg:px-8">
          <span className="py-2 pr-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Browse
          </span>
          {KINDS.map((k) => (
            <button
              key={k.id}
              onClick={() => navigate({ name: "browse", kind: k.id })}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-accent",
                pathname === "/browse" && activeKind === k.id &&
                  "bg-accent text-foreground",
              )}
            >
              {k.label}
            </button>
          ))}
          <span className="ml-2 h-4 w-px bg-border" />
          <div className="flex items-center gap-1 overflow-x-auto mask-fade-r">
            {GENRES.slice(0, 10).map((g) => (
              <button
                key={g.id}
                onClick={() => navigate({ name: "browse", genre: g.id })}
                className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
