import { started } from "@/features/jobs/format";
import type { WorkflowSummary } from "@/lib/api";

interface Props {
  workflows: WorkflowSummary[];
  shown: string;
  onShow: (id: string) => void;
}

export function RecentWorkflows({ workflows, shown, onShow }: Props) {
  if (!workflows.length) {
    return null;
  }

  return (
    <select aria-label="Recent runs" value={shown} onChange={(event) => onShow(event.target.value)} className="h-control max-w-56 rounded-control bg-input px-3 text-sm text-secondary">
      <option value="">Recent runs</option>

      {workflows.map((workflow) => (
        <option key={workflow.id} value={workflow.id}>
          {workflow.status} · {started(workflow.created_ms)} · {workflow.settled}/{workflow.stages}
        </option>
      ))}
    </select>
  );
}
