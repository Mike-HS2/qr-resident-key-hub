import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path d="M11 14v-3a5 5 0 0 1 10 0v3" fill="none" strokeWidth="2.4" strokeLinecap="round" className="stroke-primary-foreground" />
      <rect x="8" y="14" width="16" height="11" rx="2.5" className="fill-primary-foreground" />
      <rect x="11.5" y="17" width="3" height="3" rx="0.6" className="fill-primary" />
      <rect x="17.5" y="17" width="3" height="3" rx="0.6" className="fill-primary" />
      <rect x="14.5" y="21" width="3" height="2" rx="0.6" className="fill-primary" />
    </svg>
  );
}

export function Logo({ className, textClassName }: { className?: string; textClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className={cn("font-display text-lg font-semibold tracking-tight", textClassName)}>SmartLock</span>
    </span>
  );
}
