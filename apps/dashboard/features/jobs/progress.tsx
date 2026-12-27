import type { JobSummary } from "@/lib/api";
import { cn } from "@/lib/utils";

import { count } from "./format";

const SEGMENTS = 32;

export function Progress({ job }: { job: JobSummary }) {
  const parts = [
    { name: "completed", value: job.completed, tone: "bg-status-ok" },
    { name: "running", value: job.running, tone: "bg-status-run" },
    { name: "failed", value: job.failed, tone: "bg-status-bad" },
    { name: "queued", value: job.queued, tone: "bg-border-hover" },
  ];
  const segmented = job.total <= SEGMENTS;

  return (
    <div>
      <p className="text-sm text-secondary">
        {count(job.completed)} of {count(job.total)} tasks completed
      </p>

      <div role="img" aria-label={parts.map((part) => `${part.value} ${part.name}`).join(", ")} className={cn("mt-2.5 flex h-3.5 overflow-hidden", segmented ? "gap-1.5" : "rounded-sm bg-border-subtle")}>
        {parts.flatMap((part) =>
          segmented
            ? Array.from({ length: part.value }, (_, index) => <i key={`${part.name}-${index}`} className={cn("min-w-0 flex-1 rounded-sm", part.tone)} />)
            : part.value > 0 && <i key={part.name} className={cn("min-w-[3px]", part.tone)} style={{ width: `${(part.value / job.total) * 100}%` }} />,
        )}
      </div>
    </div>
  );
}
