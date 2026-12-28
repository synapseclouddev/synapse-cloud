import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Mock({ label, caption, children, className }: { label: string; caption: string; children: ReactNode; className?: string }) {
  return (
    <figure className={cn("min-w-0", className)}>
      <div role="img" aria-label={label}>
        <div aria-hidden inert className="pointer-events-none select-none">
          {children}
        </div>
      </div>

      <figcaption className="mt-3 text-sm text-secondary">{caption}</figcaption>
    </figure>
  );
}

export function Window({ title, children, className, clip }: { title: string; children: ReactNode; className?: string; clip?: boolean }) {
  return (
    <div className={cn("overflow-hidden rounded-[10px] border border-border-hover bg-background", className)}>
      <div className="flex min-h-9 items-center gap-2 border-b border-border bg-surface px-3">
        {[0, 1, 2].map((dot) => <span key={dot} className="size-2.5 rounded-full bg-border-strong" />)}
        <span className="min-w-0 flex-1 py-1.5 pr-3 text-center text-xs break-words sm:pr-12 text-secondary">{title}</span>
      </div>

      {clip ? (
        <div className="relative max-h-[660px] overflow-hidden after:absolute after:inset-x-0 after:top-[596px] md:max-h-[820px] md:after:top-[756px] after:h-16 after:bg-linear-to-t after:from-[#0c0c0e] after:to-transparent">
          {children}
        </div>
      ) : children}
    </div>
  );
}
