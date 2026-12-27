import type { ComponentProps, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("overflow-clip rounded-card border border-border bg-surface", className)} {...props} />;
}

export function PanelHeader({ title, description, aside, className }: { title: ReactNode; description?: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <header className={cn("flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border-subtle px-card py-2", description && "py-3", className)}>
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold wrap-anywhere">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-secondary">{description}</p>}
      </div>
      {aside}
    </header>
  );
}

export function PanelBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-card", className)} {...props} />;
}
