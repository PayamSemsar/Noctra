import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="relative inline-flex size-8 items-center justify-center">
        <svg
          viewBox="0 0 32 32"
          className="size-full"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mf-logo-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="oklch(0.7 0.24 16)" />
              <stop offset="1" stopColor="oklch(0.55 0.22 350)" />
            </linearGradient>
          </defs>
          <rect
            x="2"
            y="2"
            width="28"
            height="28"
            rx="8"
            fill="url(#mf-logo-g)"
          />
          <path
            d="M16 8c-2.6-1.6-5.8-2.2-9-1.6v13.2c3.2-.6 6.4 0 9 1.6 2.6-1.6 5.8-2.2 9-1.6V6.4c-3.2-.6-6.4 0-9 1.6Z"
            fill="oklch(0.16 0.012 280)"
            fillOpacity="0.92"
          />
          <path
            d="M16 8.4v13.2"
            stroke="oklch(0.7 0.24 16)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-tight">
          <span className="text-primary">Noc</span>tra
        </span>
        <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
          read · follow · repeat
        </span>
      </span>
    </span>
  );
}
