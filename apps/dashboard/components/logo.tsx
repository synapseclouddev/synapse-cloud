import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <svg className={cn("size-5 shrink-0", className)} viewBox="0 0 64 64" aria-label="synapse" fill="currentColor">
      <path stroke="currentColor" strokeWidth="4" strokeLinecap="round" d="M32 32 14 16M32 32l18-16M32 32 14 48M32 32l18 16" />
      <circle cx="32" cy="32" r="7" />
      <circle cx="14" cy="16" r="4" />
      <circle cx="50" cy="16" r="4" />
      <circle cx="14" cy="48" r="4" />
      <circle cx="50" cy="48" r="4" />
    </svg>
  );
}
