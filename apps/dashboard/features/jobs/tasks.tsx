import { ChevronLeft, ChevronRight, Laptop } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Task } from "@/lib/api";
import { cn } from "@/lib/utils";

import { taskTime } from "./format";
import { Status } from "./status";

const head = "sticky top-0 z-10 h-9 bg-surface px-3 text-left text-[13px] font-medium text-secondary shadow-[inset_0_-1px_0_var(--border)]";
const cell = "h-10 truncate px-3 whitespace-nowrap";

interface Props {
  tasks: Task[] | null;
  selected: number | null;
  status: string;
  page: number;
  next: boolean;
  onSelect: (task: number) => void;
  onStatus: (status: string) => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function TasksTable({ tasks, selected, status, page, next, onSelect, onStatus, onPrevious, onNext }: Props) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full table-fixed border-collapse text-[13px]">
          <thead>
            <tr>
              <th className={cn(head, "w-[72px]")}>Task</th>
              <th className={cn(head, "w-[112px]")}>
                <select aria-label="Filter tasks by status" value={status} onChange={(event) => onStatus(event.target.value)} className="-ml-1 border-0 bg-transparent px-1 text-[13px] text-secondary">
                  <option value="">Status</option>
                  <option value="running">Running</option>
                  <option value="queued">Queued</option>
                  <option value="failed">Failed</option>
                  <option value="done">Done</option>
                </select>
              </th>
              <th className={head}>Node</th>
              <th className={cn(head, "w-[72px] text-right")}>Time</th>
            </tr>
          </thead>

          <tbody>
            {tasks?.map((task) => {
              const active = task.task_id === selected;

              return (
                <tr
                  key={task.task_id}
                  onClick={() => onSelect(task.task_id)}
                  aria-selected={active}
                  className={cn("cursor-pointer border-b border-border-subtle", active ? "bg-status-run/10 shadow-[inset_3px_0_0_var(--status-run)]" : "hover:bg-surface-hover")}
                >
                  <td className={cn(cell, "font-mono")}>
                    <button type="button">#{task.task_id}</button>
                  </td>
                  <td className={cell}>
                    <Status value={task.status} />
                  </td>
                  <td className={cell} title={task.agent ?? undefined}>
                    {task.agent ? (
                      <span className="flex items-center gap-2">
                        <Laptop className="size-4 shrink-0 text-secondary" strokeWidth={1.75} aria-hidden="true" />
                        <span className="truncate">{task.agent}</span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={cn(cell, "text-right tabular-nums")}>{taskTime(task.elapsed_ms)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!tasks && <p className="p-4 text-[13px] text-secondary">Loading tasks…</p>}
        {tasks?.length === 0 && <p className="p-4 text-[13px] text-secondary">{status ? "No task with this status." : "No task yet."}</p>}
      </div>

      {(page > 1 || next) && (
        <div className="flex items-center justify-end gap-2 border-t border-border py-1.5 text-[13px] text-secondary">
          Page {page}
          <Button size="icon-sm" variant="ghost" aria-label="Previous tasks" disabled={page === 1} onClick={onPrevious}>
            <ChevronLeft />
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Next tasks" disabled={!next} onClick={onNext}>
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}
