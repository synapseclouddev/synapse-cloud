import { Field, Input } from "@/components/ui/input";
import type { Node } from "@/lib/api";

import type { LimitsForm } from "./limits";

interface Props {
  node: Node;
  form: LimitsForm;
  onChange: (change: Partial<LimitsForm>) => void;
}

export function LimitsFields({ node, form, onChange }: Props) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Processor cores" hint={`${node.cpus} in the machine`}>
          <Input type="number" min={0.1} max={node.cpus} step="any" inputMode="decimal" placeholder={String(node.cpus)} value={form.cores} onChange={(event) => onChange({ cores: event.target.value })} />
        </Field>

        <Field label="Memory (GB)" hint={`${Math.round((node.memory_mb / 1024) * 10) / 10} offered`}>
          <Input type="number" min={0.1} max={node.memory_mb / 1024} step="any" inputMode="decimal" placeholder={String(Math.round((node.memory_mb / 1024) * 10) / 10)} value={form.gigabytes} onChange={(event) => onChange({ gigabytes: event.target.value })} />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.timed} onChange={(event) => onChange({ timed: event.target.checked })} />
        Take tasks only at certain hours
      </label>

      {form.timed && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="From">
            <Input type="time" required value={form.from} onChange={(event) => onChange({ from: event.target.value })} />
          </Field>

          <Field label="To" hint="In your time zone">
            <Input type="time" required value={form.to} onChange={(event) => onChange({ to: event.target.value })} />
          </Field>
        </div>
      )}

      <ul className="list-disc space-y-1 pl-4 text-xs text-secondary">
        <li>Processor: also slows the running tasks, within seconds. Needs an agent from version 0.13.0.</li>
        <li>Memory and hours: apply to new tasks. The running ones finish as they are.</li>
      </ul>
    </>
  );
}
