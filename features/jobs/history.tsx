import type { Task, TaskDetail } from "@/lib/api";
import { usePoll } from "@/lib/use-poll";

const INTERVAL = 1500;

export function TaskHistory({ task }: { task: Task }) {
  const open = task.status !== "done" && task.status !== "failed";
  const { data } = usePoll<TaskDetail>(`/v1/tasks/${task.task_id}?status=${task.status}`, INTERVAL, () => open);

  if (!data?.events) {
    return null;
  }

  return (
    <div className="max-h-32 shrink-0 overflow-auto border-b border-border px-4 py-2 text-xs leading-5 text-secondary">
      {data.status === "pending" && (
        <ul aria-label="Why the task waits" className="mb-1 text-foreground">
          {data.nodes.length === 0 && <li>No node has joined the cluster.</li>}
          {data.nodes.map((node, index) => (
            <li key={index}>
              {node.node}: {node.lacks.length ? `lacks ${node.lacks.join("; ")}` : "can run it"}
            </li>
          ))}
        </ul>
      )}

      <ol aria-label="Events of the task">
        {data.events.map((event, index) => (
          <li key={index}>
            <time className="tabular-nums">{new Date(event.at_ms).toLocaleTimeString()}</time> {event.kind}
            {event.node ? ` on ${event.node}` : ""}
            {event.detail ? `: ${event.detail}` : ""}
          </li>
        ))}
      </ol>
    </div>
  );
}
