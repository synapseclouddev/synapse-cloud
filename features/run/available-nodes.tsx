import { Laptop, Monitor } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { available } from "@/lib/api";
import { useCluster } from "@/lib/cluster";
import { cn } from "@/lib/utils";

const PAGE = 50;

export function AvailableNodes() {
  const { nodes } = useCluster();
  const [limit, setLimit] = useState(PAGE);
  const active = nodes.filter(available);

  return (
    <Panel>
      <PanelHeader title="Available nodes" aside={<span className="text-sm tabular-nums text-secondary">{active.length}</span>} />

      {!active.length && <EmptyState icon={Monitor} title="No node available" className="py-6" />}

      <ul className="max-h-80 divide-y divide-border-subtle overflow-auto">
        {active.slice(0, limit).map((node) => {
          const capabilities = [...new Set([...(node.shell ? ["shell"] : ["wasm only"]), ...node.labels])];

          return (
            <li key={node.agent_id} className="flex items-start gap-4 px-card py-3">
              <Laptop className="mt-1 size-[18px] shrink-0 text-secondary" aria-hidden />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <p title={node.name} className="truncate text-sm font-semibold">
                    {node.name}
                  </p>
                  <span className={cn("flex shrink-0 items-center gap-1.5 text-[13px] capitalize", node.state === "busy" ? "text-status-run" : "text-status-ok")}>
                    <span aria-hidden className="size-2 rounded-full bg-current" />
                    {node.state}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap gap-2">
                  {capabilities.map((capability) => (
                    <span key={capability} className="max-w-full truncate rounded-md border border-border px-2 py-0.5 font-mono text-xs text-secondary">
                      {capability}
                    </span>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {active.length > limit && (
        <div className="border-t border-border-subtle p-2">
          <Button type="button" variant="ghost" size="sm" className="w-full" onClick={() => setLimit(limit + PAGE)}>
            Show more ({active.length - limit})
          </Button>
        </div>
      )}
    </Panel>
  );
}
