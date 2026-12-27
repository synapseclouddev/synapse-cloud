import { memo } from "react";

import { StatusIcon } from "@/components/ui/status-icon";
import { cn } from "@/lib/utils";

import { splitTitle, type Card } from "./card";

interface Props {
  stage: Card;
  x: number;
  y: number;
  width: number;
  height: number;
  onOpen: (name: string) => void;
}

export const WorkflowStage = memo(function WorkflowStage({ stage, x, y, width, height, onOpen }: Props) {
  const { title, state } = stage;
  const { name, values } = splitTitle(title);
  const shards = stage.shards > 1 ? `${stage.finished ? `${stage.finished}/` : ""}${stage.shards} shards` : "";
  const second = [values, shards].filter(Boolean).join(" · ");

  return (
    <li className="absolute" style={{ left: x, top: y, width, height }}>
      <button
        type="button"
        title={title}
        onClick={() => onOpen(stage.name)}
        className={cn(
          "flex size-full items-center gap-2.5 rounded-lg border bg-input px-3 text-left hover:bg-surface-hover",
          state === "running" ? "border-status-run/60" : state === "failed" ? "border-status-bad/50" : "border-border",
        )}
      >
        <StatusIcon status={state} />

        <span className="min-w-0 flex-1">
          <span className="block truncate font-mono text-[13px] font-semibold">{name}</span>
          {second && <span className="block truncate font-mono text-xs text-secondary">{second}</span>}
        </span>
      </button>
    </li>
  );
});
