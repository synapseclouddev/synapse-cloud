import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

import type { JobSummary } from "@/lib/api";
import { cn } from "@/lib/utils";

import { duration, fullDate, started } from "./format";
import { Status } from "./status";

const head = "sticky top-0 z-10 h-10 bg-background px-3 text-left text-[13px] font-medium text-secondary shadow-[inset_0_-1px_0_var(--border)] first:pl-5";
const cell = "h-11 truncate px-3 whitespace-nowrap first:pl-5";

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) {
      return;
    }

    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(timer);
  }, [active]);

  return now;
}

interface Props {
  jobs: JobSummary[] | null;
  skew: number;
  selected: string;
  compact: boolean;
  ascending: boolean;
  onSelect: (job: string) => void;
  onSort: () => void;
}

export function JobsTable({ jobs, skew, selected, compact, ascending, onSelect, onSort }: Props) {
  const now = useNow(!!jobs?.some((job) => job.started_ms !== null && job.finished_ms === null)) + skew;
  const Sort = ascending ? ArrowUp : ArrowDown;
  const wide = compact ? "hidden 2xl:table-cell" : "hidden sm:table-cell";

  return (
    <table className="w-full table-fixed border-collapse text-[13px] sm:text-sm">
      <thead>
        <tr>
          <th className={head}>Job</th>
          <th className={cn(head, "w-[118px]")}>Status</th>
          <th className={cn(head, "w-[84px]")}>Tasks</th>
          <th className={cn(head, "w-[104px]", wide)}>Duration</th>
          <th className={cn(head, "w-[132px]", wide)} aria-sort={ascending ? "ascending" : "descending"}>
            <button type="button" onClick={onSort} className="flex items-center gap-1.5 text-foreground">
              Started <Sort className="size-3.5" />
            </button>
          </th>
        </tr>
      </thead>

      <tbody>
        {!jobs &&
          Array.from({ length: 12 }, (_, row) => (
            <tr key={row} className="border-b border-border-subtle">
              <td colSpan={5} className="h-11 px-5">
                <span className="block h-3 animate-pulse rounded bg-surface-hover" />
              </td>
            </tr>
          ))}

        {jobs?.map((job) => {
          const active = job.id === selected;
          const elapsed = job.started_ms === null ? null : (job.finished_ms ?? now) - job.started_ms;

          return (
            <tr
              key={job.id}
              onClick={() => onSelect(job.id)}
              aria-selected={active}
              className={cn(
                "cursor-pointer border-b border-border-subtle transition-colors",
                active ? "bg-status-run/10 shadow-[inset_3px_0_0_var(--status-run)]" : "hover:bg-surface-hover",
              )}
            >
              <td className={cn(cell, "font-mono font-medium")} title={job.id}>
                <button type="button" className="block max-w-full truncate focus-visible:underline focus-visible:outline-none">
                  {job.id}
                </button>
              </td>
              <td className={cell}>
                <Status value={job.status} />
              </td>
              <td className={cn(cell, "tabular-nums")}>
                {job.completed}/{job.total}
              </td>
              <td className={cn(cell, "tabular-nums", wide)}>{duration(elapsed)}</td>
              <td className={cn(cell, "tabular-nums", wide)} title={fullDate(job.started_ms)}>
                {started(job.started_ms)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
