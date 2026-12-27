import { CircleCheck, CircleX, Clock, LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

const STATUSES = {
  running: { label: "Running", icon: LoaderCircle, tone: "text-status-run", spin: true },
  done: { label: "Done", icon: CircleCheck, tone: "text-status-ok", spin: false },
  failed: { label: "Failed", icon: CircleX, tone: "text-status-bad", spin: false },
  queued: { label: "Queued", icon: Clock, tone: "text-secondary", spin: false },
  pending: { label: "Queued", icon: Clock, tone: "text-secondary", spin: false },
  staging: { label: "Staging", icon: Clock, tone: "text-secondary", spin: false },
};

export function Status({ value, className }: { value: string; className?: string }) {
  const { label, icon: Icon, tone, spin } = STATUSES[value as keyof typeof STATUSES] ?? STATUSES.queued;

  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", tone, className)}>
      <Icon className={cn("size-4 shrink-0", spin && "animate-spin motion-reduce:animate-none")} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </span>
  );
}
