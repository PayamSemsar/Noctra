import Link from "next/link";
import { Logo } from "./logo";
import { ShieldCheck, Heart } from "lucide-react";

const COLS: { title: string; links: string[] }[] = [
  {
    title: "Discover",
    links: ["Latest updates", "Popular series", "Top rated", "New releases"],
  },
  {
    title: "Library",
    links: ["Manga", "Manhwa", "Manhua", "Completed series"],
  },
  {
    title: "Creators",
    links: ["Upload a series", "Uploader guidelines", "Content policy", "Payouts"],
  },
  {
    title: "Support",
    links: ["Help center", "Report a chapter", "Ad policy", "Contact us"],
  },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/70 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-6">
          <div className="col-span-2 lg:col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Noctra is a reader for manga, manhwa, manhua and comics.
              Updated daily with the freshest chapters.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-md border border-border/70 bg-card/50 px-3 py-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" />
              Verified uploader program · v3.2
            </div>
          </div>
          {COLS.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold">{col.title}</h3>
              <ul className="mt-3 space-y-2">
                {col.links.map((l) => (
                  <li key={l}>
                    <Link
                      href="#"
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border/70 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Noctra. All series are property of
            their respective creators. Reader content is user-submitted.
          </p>
          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            Built with <Heart className="size-3 text-primary" /> for readers
            everywhere
          </p>
        </div>
      </div>
    </footer>
  );
}
