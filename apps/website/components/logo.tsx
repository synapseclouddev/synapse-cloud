import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-label="synapse" className={cn("size-5 shrink-0", className)} fill="currentColor">
      <g stroke="currentColor" strokeWidth="4" strokeLinecap="round">
        <path d="M32 32 14 16M32 32l18-16M32 32 14 48M32 32l18 16" />
      </g>
      <circle cx="32" cy="32" r="7" />
      <circle cx="14" cy="16" r="4" />
      <circle cx="50" cy="16" r="4" />
      <circle cx="14" cy="48" r="4" />
      <circle cx="50" cy="48" r="4" />
    </svg>
  );
}
