import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Props = HTMLAttributes<HTMLSpanElement> & { tone?: "neutral" | "ok" | "bad" | "inverse" | "success" | "warning" | "danger" | "info" };

export function Badge({ className, tone = "neutral", ...props }: Props) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 align-middle text-[13px] font-medium leading-none [&_svg]:size-3.5 [&_svg]:shrink-0",
        tone === "neutral" && "border-border text-secondary",
        tone === "ok" && "border-foreground/60 text-foreground",
        tone === "bad" && "border-foreground bg-foreground text-primary-foreground",
        tone === "inverse" && "border-foreground bg-foreground text-primary-foreground",
        tone === "success" && "border-status-ok/30 bg-status-ok/10 text-status-ok",
        tone === "warning" && "border-status-warn/30 bg-status-warn/10 text-status-warn",
        tone === "danger" && "border-status-bad/30 bg-status-bad/10 text-status-bad",
        tone === "info" && "border-status-run/30 bg-status-run/10 text-status-run",
        className,
      )}
      {...props}
    />
  );
}
