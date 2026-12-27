import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/dialog";
import { api, type Node, type NodeLimits } from "@/lib/api";

import { read, write } from "./limits";
import { LimitsFields } from "./limits-fields";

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
        <LimitsFields node={node} form={form} onChange={(change) => setForm({ ...form, ...change })} />

        {error && (
          <p role="alert" className="text-sm text-status-bad">
            {error}
          </p>
        )}
      </div>
    </ConfirmDialog>
  );
}
