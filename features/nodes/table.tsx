import type { Node } from "@/lib/api";
import { cn } from "@/lib/utils";

import { ago } from "./format";
import { CpuUsage, MemoryUsage, UsageHistory } from "./meters";
import { NodeActions, NodeCapabilities, NodeIdentity, NodeStatusBadge, type NodeHandlers } from "./parts";
import { disk } from "./usage";

const COLUMNS = [
  { label: "Node", width: "auto" },
  { label: "Status", width: 128 },
  { label: "CPU", width: 148 },
  { label: "Memory", width: 148 },
  { label: "History", width: 136 },
  { label: "Running", width: 92 },
  { label: "Completed", width: 108 },
  { label: "Last seen", width: 104 },
];

const cell = "px-3 py-2.5 align-middle whitespace-nowrap first:pl-5 last:pr-5";

const running = (node: Node) => (node.usage?.slots ? `${node.running} of ${node.usage.slots}` : node.running);

function DiskFree({ node }: { node: Node }) {
  const free = node.usage && disk(node.usage);

  return free ? <span className="text-[13px] text-secondary tabular-nums">Disk {free}</span> : null;
}

interface Props extends NodeHandlers {
  nodes: Node[];
}

function NodeRow({ node, ...handlers }: { node: Node } & NodeHandlers) {
  return (
    <tbody className="border-t border-border transition-colors hover:bg-surface-hover/60">
      <tr className="h-15">
        <td className={cell}>
          <NodeIdentity node={node} />
        </td>
        <td className={cell}>
          <NodeStatusBadge node={node} />
        </td>
        <td className={cell}>
          <CpuUsage node={node} />
        </td>
        <td className={cell}>
          <MemoryUsage node={node} />
        </td>
        <td className={cell}>
          <UsageHistory node={node} />
        </td>
        <td className={cn(cell, "tabular-nums")}>{running(node)}</td>
        <td className={cn(cell, "tabular-nums")}>{node.completed}</td>
        <td className={cn(cell, "text-secondary tabular-nums")}>{ago(node.last_seen_secs)}</td>
      </tr>

      <tr>
        <td colSpan={COLUMNS.length} className="px-5">
          <div className="flex min-h-11 items-center justify-between gap-3 border-t border-border py-1.5">
            <NodeCapabilities node={node} />
            <div className="flex shrink-0 items-center gap-3">
              <DiskFree node={node} />
              <NodeActions node={node} {...handlers} />
            </div>
          </div>
        </td>
      </tr>
    </tbody>
  );
}

function NodeCard({ node, ...handlers }: { node: Node } & NodeHandlers) {
  const values = [
    ["Running", running(node)],
    ["Completed", node.completed],
    ["Last seen", ago(node.last_seen_secs)],
  ];

  return (
    <li className="space-y-3 rounded-lg border border-border bg-surface p-3">
      <div className="flex items-start justify-between gap-3">
        <NodeIdentity node={node} />
        <NodeStatusBadge node={node} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <CpuUsage node={node} />
        <MemoryUsage node={node} />
      </div>

      <UsageHistory node={node} />
      <DiskFree node={node} />

      <dl className="grid grid-cols-3 gap-2">
        {values.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[11px] tracking-wide text-secondary uppercase">{label}</dt>
            <dd className="text-sm tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-3">
        <NodeCapabilities node={node} />
        <NodeActions node={node} {...handlers} />
      </div>
    </li>
  );
}

export function NodesTable({ nodes, ...handlers }: Props) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-border bg-surface md:block 2xl:overflow-visible">
        <table className="w-full min-w-[1040px] table-fixed border-collapse text-sm">
          <colgroup>
            {COLUMNS.map((column) => (
              <col key={column.label} style={{ width: column.width }} />
            ))}
          </colgroup>

          <thead>
            <tr>
              {COLUMNS.map((column) => (
                <th
                  key={column.label}
                  className="sticky top-0 z-10 h-10 bg-surface px-3 text-left text-[13px] font-medium text-secondary shadow-[inset_0_-1px_0_var(--border)] first:rounded-tl-lg first:pl-5 last:rounded-tr-lg last:pr-5"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>

          {nodes.map((node) => (
            <NodeRow key={node.agent_id} node={node} {...handlers} />
          ))}
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {nodes.map((node) => (
          <NodeCard key={node.agent_id} node={node} {...handlers} />
        ))}
      </ul>
    </>
  );
}
