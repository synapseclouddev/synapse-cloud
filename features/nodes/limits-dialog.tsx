import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { api, type Node, type NodeLimits } from "@/lib/api";

import { read, write } from "./limits";

interface Props {
  node: Node & { limits: NodeLimits };
  onClose: () => void;
  onSaved: () => Promise<unknown>;
}

const offset = () => new Date().getTimezoneOffset();

export function LimitsDialog({ node, onClose, onSaved }: Props) {
  const [form, setForm] = useState(() => read(node.limits, offset()));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const set = (change: Partial<typeof form>) => setForm({ ...form, ...change });

  const save = async () => {
    setPending(true);
    setError("");

    try {
      await api.limit(node.key, write(form, offset()));
      await onSaved();
      onClose();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <ConfirmDialog
      open
      onClose={onClose}
      onConfirm={save}
      title={`Limits of ${node.name}`}
      description="What the tasks of this cluster may use on this machine. Leave a field empty for no limit."
      confirmLabel="Save"
      pending={pending}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Processor cores" hint={`${node.cpus} in the machine`}>
            <Input type="number" min={0.1} max={node.cpus} step="any" inputMode="decimal" placeholder={String(node.cpus)} value={form.cores} onChange={(event) => set({ cores: event.target.value })} />
          </Field>

          <Field label="Memory (GB)" hint={`${Math.round((node.memory_mb / 1024) * 10) / 10} offered`}>
            <Input type="number" min={0.1} max={node.memory_mb / 1024} step="any" inputMode="decimal" placeholder={String(Math.round((node.memory_mb / 1024) * 10) / 10)} value={form.gigabytes} onChange={(event) => set({ gigabytes: event.target.value })} />
          </Field>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.timed} onChange={(event) => set({ timed: event.target.checked })} />
          Take tasks only at certain hours
        </label>

        {form.timed && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="From">
              <Input type="time" required value={form.from} onChange={(event) => set({ from: event.target.value })} />
            </Field>

            <Field label="To" hint="In your time zone">
              <Input type="time" required value={form.to} onChange={(event) => set({ to: event.target.value })} />
            </Field>
          </div>
        )}

        <ul className="list-disc space-y-1 pl-4 text-xs text-secondary">
          <li>Processor: also slows the running tasks, within seconds. Needs an agent from version 0.13.0.</li>
          <li>Memory and hours: apply to new tasks. The running ones finish as they are.</li>
        </ul>

        {error && (
          <p role="alert" className="text-sm text-status-bad">
            {error}
          </p>
        )}
      </div>
    </ConfirmDialog>
  );
}
