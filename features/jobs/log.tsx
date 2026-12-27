import { ArrowDownToLine, Download, Maximize2, Minimize2, Pause, Play } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { api, type Task } from "@/lib/api";
import { cn } from "@/lib/utils";

import { TaskHistory } from "./history";
import { useTaskLog } from "./use-task-log";

interface Props {
  job: string;
  id: number;
  task: Task | null;
  expanded: boolean;
  onExpand?: () => void;
  className?: string;
}

export function TaskLog({ job, id, task, expanded, onExpand, className }: Props) {
  const running = task?.status === "running";
  const [follow, setFollow] = useState(true);
  const [error, setError] = useState("");
  const { text, loading, failure, earlier, loadEarlier } = useTaskLog(job, id, running, follow);
  const box = useRef<HTMLPreElement>(null);
  const atEnd = useRef(true);

  useLayoutEffect(() => {
    if (follow && atEnd.current && box.current) {
      box.current.scrollTop = box.current.scrollHeight;
    }
  }, [text, follow]);

  const track = () => {
    const { scrollTop, scrollHeight, clientHeight } = box.current!;

    atEnd.current = scrollHeight - scrollTop - clientHeight < 8;
  };

  const toEnd = () => {
    atEnd.current = true;
    setFollow(true);
    box.current!.scrollTop = box.current!.scrollHeight;
  };

  const report = (action: Promise<unknown>) => {
    setError("");
    action.catch((reason: Error) => setError(reason.message));
  };

  const files = (task?.outputs ?? []).filter((name) => name !== "output.log" || earlier);
  const Size = expanded ? Minimize2 : Maximize2;

  return (
    <section aria-label={`Task #${id} log`} className={cn("flex min-h-0 flex-col overflow-hidden rounded-lg border border-border bg-input", className)}>
      <header className="flex items-center justify-between gap-2 border-b border-border py-1 pr-1.5 pl-4">
        <h3 className="min-w-0 truncate text-[13px] font-medium">
          Task #{id} · Log
          {task && (
            <span className="ml-2 font-normal text-secondary">
              {task.attempts} {task.attempts === 1 ? "attempt" : "attempts"}
            </span>
          )}
        </h3>

        <div className="flex shrink-0 items-center">
          {running && (
            <Button size="icon-sm" variant="ghost" aria-label={follow ? "Pause following" : "Follow the log"} onClick={() => setFollow(!follow)}>
              {follow ? <Pause /> : <Play />}
            </Button>
          )}
          <Button size="icon-sm" variant="ghost" aria-label="Go to the end" onClick={toEnd}>
            <ArrowDownToLine />
          </Button>
          <CopyButton text={text} label="Copy log" size="icon" />
          {onExpand && (
            <Button size="icon-sm" variant="ghost" aria-label={expanded ? "Shrink log" : "Expand log"} onClick={onExpand}>
              <Size />
            </Button>
          )}
        </div>
      </header>

      {task?.outcome && task.status !== "done" && <p className="border-b border-border px-4 py-2 text-[13px] text-status-bad">{task.outcome}</p>}
      {task && <TaskHistory task={task} />}
      {(failure || error) && <p className="border-b border-border px-4 py-2 text-[13px] text-status-bad">{failure || error}</p>}

      <pre ref={box} onScroll={track} className="min-h-0 flex-1 overflow-auto px-4 py-3 font-mono text-xs leading-5 whitespace-pre text-secondary">
        {earlier && (
          <button type="button" onClick={() => report(loadEarlier())} className="mb-2 block text-status-run hover:underline">
            Load earlier lines
          </button>
        )}
        <span>{loading ? "Loading log…" : text || (running ? "(waiting for output)" : "(no output)")}</span>
      </pre>

      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-border p-2">
          {files.map((name) => (
            <Button size="sm" variant="outline" key={name} onClick={() => report(api.download(id, name))}>
              <Download /> {name}
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}
