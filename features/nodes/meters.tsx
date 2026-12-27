import type { Node } from "@/lib/api";
import { cn } from "@/lib/utils";

import { gigabytes } from "./format";
import { percent, points, size } from "./usage";

const tone = (value: number) => (value >= 90 ? "bg-status-bad" : value >= 70 ? "bg-status-warn" : "bg-status-run");

function Meter({ label, value, text }: { label: string; value: number; text: string }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm tabular-nums">{text}</p>

      <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border-subtle">
        <i className={cn("block h-full rounded-full transition-[width] duration-500", tone(value))} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function NoData({ capacity }: { capacity: string }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm tabular-nums">{capacity}</p>
      <p className="truncate text-xs text-muted-foreground">no data</p>
    </div>
  );
}

export function CpuUsage({ node }: { node: Node }) {
  if (node.usage?.cpu_percent === undefined) {
    return <NoData capacity={`${node.cpus} cores`} />;
  }

  const value = Math.round(node.usage.cpu_percent);

  return <Meter label={`CPU of ${node.name}`} value={value} text={`${value}% of ${node.cpus} cores`} />;
}

export function MemoryUsage({ node }: { node: Node }) {
  if (!node.usage) {
    return <NoData capacity={`${gigabytes(node.memory_mb)} GB`} />;
  }

  const { memory_used_mb: used, memory_total_mb: total } = node.usage;

  return <Meter label={`Memory of ${node.name}`} value={percent(used, total)} text={`${size(used)} of ${size(total)} GB`} />;
}

const WIDTH = 120;
const HEIGHT = 32;

export function UsageHistory({ node }: { node: Node }) {
  const { history, usage } = node;

  if (!usage || !history || history.length < 2) {
    return <span className="text-xs text-muted-foreground">no data</span>;
  }

  return (
    <svg role="img" aria-label={`Recent CPU and memory use of ${node.name}`} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="h-8 w-full">
      <title>CPU (blue) and memory (grey), last 5 minutes</title>
      <polyline fill="none" strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="stroke-muted-foreground" points={points(history, (sample) => percent(sample.memory_used_mb, usage.memory_total_mb), WIDTH, HEIGHT)} />
      <polyline fill="none" strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="stroke-status-run" points={points(history, (sample) => sample.cpu_percent, WIDTH, HEIGHT)} />
    </svg>
  );
}
