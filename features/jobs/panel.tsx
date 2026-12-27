import { X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import type { JobDetail, Task, TaskPage } from "@/lib/api";
import { usePoll } from "@/lib/use-poll";
import { cn } from "@/lib/utils";

import { count } from "./format";
import { TaskLog } from "./log";
import { Progress } from "./progress";
import { Status } from "./status";
import { Tabs } from "./tabs";
import { TasksTable } from "./tasks";

const INTERVAL = 1500;

const BADGES = {
  running: "border-status-run/40 bg-status-run/10",
  done: "border-status-ok/30 bg-status-ok/10",
  failed: "border-status-bad/30 bg-status-bad/10",
  queued: "border-border",
};

interface Props {
  id: string;
  task: number | null;
  onTask: (task: number) => void;
  onClose: () => void;
}

export function JobPanel({ id, task, onTask, onClose }: Props) {
  const [tab, setTab] = useState<"tasks" | "logs">("tasks");
  const [status, setStatus] = useState("");
  const [cursors, setCursors] = useState<number[]>([]);
  const [expanded, setExpanded] = useState(false);

  const base = `/v1/history/${encodeURIComponent(id)}`;
  const job = usePoll<JobDetail>(base, INTERVAL, (data) => data.finished_ms === null);
  const settled = !!job.data && job.data.finished_ms !== null;

  const params = new URLSearchParams();

  if (status) {
    params.set("status", status);
  }

  if (cursors.length) {
    params.set("cursor", String(cursors.at(-1)));
  }

  const page = usePoll<TaskPage>(`${base}/tasks?${params}`, INTERVAL, () => !settled);
  const tasks = page.data?.items ?? null;
  const shown = task ?? (tasks?.find((item) => item.status === "failed") ?? tasks?.[0])?.task_id ?? null;
  const listed = tasks?.find((item) => item.task_id === shown);
  const fetched = usePoll<Task>(task !== null && tasks && !listed ? `${base}/tasks/${task}` : null, INTERVAL, () => !settled);
  const selected = listed ?? fetched.data;
  const open = job.status !== 404 && (job.data || tasks || shown !== null);

  useEffect(() => {
    if (task === null && shown !== null) {
      onTask(shown);
    }
  }, [task, shown, onTask]);

  return (
    <aside aria-label="Job details" className="absolute inset-0 z-20 flex min-h-0 flex-col bg-surface lg:static lg:w-[39%] lg:min-w-[430px] lg:shrink-0 lg:border-l lg:border-border">
      <header className="space-y-3 px-5 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium tracking-wider text-secondary uppercase">Job details</span>
          <Button size="icon-sm" variant="ghost" aria-label="Close job details" onClick={onClose}>
            <X />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="min-w-0 font-mono text-xl font-semibold break-all">{id}</h2>
          <CopyButton text={id} label="Copy job ID" size="icon" />
          {job.data && <Status value={job.data.status} className={cn("rounded-md border px-2 py-0.5 text-[13px]", BADGES[job.data.status])} />}
        </div>

        {job.data && <Progress job={job.data} />}
      </header>

      {job.status === 404 && <p className="px-5 text-sm text-secondary">The server no longer holds this job.</p>}
      {job.error && job.status !== 404 && <p className="px-5 pb-2 text-[13px] text-status-bad">{job.error}. Reconnecting…</p>}
      {job.loading && !open && <p className="px-5 text-sm text-secondary">Loading job…</p>}

      {open && (
        <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 pb-5">
          <Tabs
            label="Job"
            value={tab}
            onChange={setTab}
            options={[
              { id: "tasks", label: job.data ? `Tasks (${count(job.data.total)})` : "Tasks" },
              { id: "logs", label: "Logs" },
            ]}
          />

          {tab === "tasks" && !expanded && (
            <TasksTable
              tasks={tasks}
              selected={shown}
              status={status}
              page={cursors.length + 1}
              next={page.data?.next_cursor != null}
              onSelect={onTask}
              onStatus={(value) => {
                setStatus(value);
                setCursors([]);
              }}
              onPrevious={() => setCursors(cursors.slice(0, -1))}
              onNext={() => page.data?.next_cursor != null && setCursors([...cursors, page.data.next_cursor])}
            />
          )}

          {tab === "logs" && (
            <label className="flex items-center gap-2 text-[13px] text-secondary">
              Task
              <select aria-label="Task of the log" value={shown ?? ""} onChange={(event) => onTask(Number(event.target.value))} className="h-8 min-w-0 flex-1 rounded-control border border-border bg-input px-2">
                {selected && !listed && <option value={selected.task_id}>#{selected.task_id}</option>}
                {tasks?.map((item) => (
                  <option key={item.task_id} value={item.task_id}>
                    #{item.task_id} · {item.status}
                    {item.agent ? ` · ${item.agent}` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}

          {shown !== null && fetched.status !== 404 && (
            <TaskLog
              key={shown}
              job={id}
              id={shown}
              task={selected}
              expanded={expanded}
              onExpand={tab === "tasks" ? () => setExpanded(!expanded) : undefined}
              className={tab === "logs" || expanded ? "flex-1" : "h-[38%] shrink-0"}
            />
          )}

          {fetched.status === 404 && <p className="text-[13px] text-secondary">The task is not part of this job.</p>}
        </div>
      )}
    </aside>
  );
}
