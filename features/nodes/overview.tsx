import { CircleCheck, Cpu, MemoryStick, Monitor, Play, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { online, type Node } from "@/lib/api";
import { cn } from "@/lib/utils";

import { gigabytes } from "./format";
import { size, totals } from "./usage";

const sum = (nodes: Node[], key: "cpus" | "memory_mb" | "running" | "completed") => nodes.reduce((total, node) => total + node[key], 0);

function ClusterMetric({ icon: Icon, label, unit, className, children }: { icon: LucideIcon; label: string; unit?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 bg-surface px-4 py-4 lg:px-5", className)}>
      <dt className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-secondary uppercase">
        <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate">{label}</span>
      </dt>

      <dd className="text-[26px] leading-8 font-semibold tabular-nums">
        {children}
        {unit && <span className="ml-1.5 text-sm font-medium text-secondary">{unit}</span>}
      </dd>
    </div>
  );
}

export function ClusterOverview({ nodes }: { nodes: Node[] }) {
  const active = nodes.filter(online);
  const used = totals(active);

  return (
    <dl aria-label="Summary" className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 lg:grid-cols-5">
      <ClusterMetric icon={Monitor} label="Active nodes" unit={`of ${nodes.length}`}>
        {active.length}
      </ClusterMetric>
      {used.reporting ? (
        <>
          <ClusterMetric icon={Cpu} label="CPU in use" unit={`of ${used.cores} cores`}>
            {used.cpu}%
          </ClusterMetric>
          <ClusterMetric icon={MemoryStick} label="Memory in use" unit={`of ${size(used.memoryTotal)} GB`}>
            {size(used.memoryUsed)}
          </ClusterMetric>
        </>
      ) : (
        <>
          <ClusterMetric icon={Cpu} label="CPU cores" unit="no usage data">
            {sum(active, "cpus")}
          </ClusterMetric>
          <ClusterMetric icon={MemoryStick} label="RAM" unit="GB, no usage data">
            {gigabytes(sum(active, "memory_mb"))}
          </ClusterMetric>
        </>
      )}
      <ClusterMetric icon={Play} label="Running">
        {sum(nodes, "running")}
      </ClusterMetric>
      <ClusterMetric icon={CircleCheck} label="Completed" className="col-span-2 lg:col-span-1">
        {sum(nodes, "completed")}
      </ClusterMetric>
    </dl>
  );
}
