import { Ban, CircleCheck, CircleX, Clock, LoaderCircle, SkipForward } from "lucide-react";

import { cn } from "@/lib/utils";

const STATUSES = {
  waiting: { icon: Clock, tone: "text-secondary" },
  queued: { icon: Clock, tone: "text-secondary" },
  running: { icon: LoaderCircle, tone: "text-status-run motion-safe:animate-spin" },
  done: { icon: CircleCheck, tone: "text-status-ok" },
  failed: { icon: CircleX, tone: "text-status-bad" },
  cancelled: { icon: Ban, tone: "text-secondary" },
  skipped: { icon: SkipForward, tone: "text-secondary" },
};

export type Status = keyof typeof STATUSES;

export function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const { icon: Icon, tone } = STATUSES[status];

  return <Icon role="img" aria-label={status} className={cn("size-4 shrink-0", tone, className)} />;
}
