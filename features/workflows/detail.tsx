import Link from "next/link";
import { useState } from "react";

import { Dialog } from "@/components/ui/dialog";
import { TaskLog } from "@/features/jobs/log";
import type { TaskPage } from "@/lib/api";
import { usePoll } from "@/lib/use-poll";

import type { Card } from "./card";

const INTERVAL = 1500;

function StageLog({ job, live }: { job: string; live: boolean }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const page = usePoll<TaskPage>(`/v1/history/${encodeURIComponent(job)}/tasks`, INTERVAL, () => live);
  const tasks = page.data?.items ?? [];
  const task = tasks.find((item) => item.task_id === chosen) ?? tasks.find((item) => item.status === "failed") ?? tasks[0];

  if (!task) {
    return <p className="text-sm text-secondary">{page.error || "Loading log…"}</p>;
  }

  return (
    <div className="grid gap-3">
      {tasks.length > 1 && (
        <select aria-label="Task of the log" value={task.task_id} onChange={(event) => setChosen(Number(event.target.value))} className="h-control rounded-control bg-input px-3 text-sm">
          {tasks.map((item) => (
            <option key={item.task_id} value={item.task_id}>
              #{item.task_id} · {item.status}
            </option>
          ))}
        </select>
      )}

      <TaskLog key={task.task_id} job={job} id={task.task_id} task={task} expanded={false} className="h-[55vh]" />
    </div>
  );
}

export function StageDetail({ stage, onClose }: { stage: Card | null; onClose: () => void }) {
  if (!stage) {
    return null;
  }

  const facts = [stage.needs.length ? `After ${stage.needs.join(", ")}` : "Start", ...stage.details].join(" · ");

  return (
    <Dialog open onClose={onClose} title={stage.title} description={facts} className="max-w-3xl sm:max-w-3xl">
      <div className="grid min-w-0 gap-3">
        <p className="font-mono text-[13px] wrap-anywhere text-secondary">{stage.text}</p>

        {stage.reason && <p className="text-sm text-status-bad">{stage.reason}</p>}

        {stage.job && (
          <>
            <StageLog job={stage.job} live={stage.state === "running" || stage.state === "queued"} />

            <Link href={`/dashboard/jobs?job=${encodeURIComponent(stage.job)}`} className="text-sm underline">
              Open the job
            </Link>
          </>
        )}
      </div>
    </Dialog>
  );
}
