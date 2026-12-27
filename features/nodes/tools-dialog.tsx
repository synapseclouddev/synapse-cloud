import { useState } from "react";

import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { api, type Install, type Node } from "@/lib/api";

import { installChoices, underway } from "./tools";

interface Props {
  node: Node;
  onClose: () => void;
  onAsked: () => Promise<unknown>;
}

function History({ install }: { install: Install }) {
  return (
    <li className="space-y-1 rounded-md border border-border p-2">
      <p className="flex justify-between gap-3 text-sm">
        <span className="font-mono">{install.tool}</span>
        <span className={install.state === "failed" ? "text-status-bad" : "text-secondary"}>{install.state}</span>
      </p>

      <p className="text-xs text-muted-foreground">
        Asked by {install.requested_by} on {new Date(install.requested_ms).toLocaleString()}
      </p>

      {install.log && (
        <details>
          <summary className="cursor-pointer text-xs text-secondary">Log</summary>
          <pre className="mt-1 max-h-48 overflow-auto font-mono text-xs whitespace-pre-wrap text-secondary">{install.log}</pre>
        </details>
      )}
    </li>
  );
}

export function ToolsDialog({ node, onClose, onAsked }: Props) {
  const [tool, setTool] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const choices = installChoices(node);
  const busy = underway(node);

  const install = async () => {
    setPending(true);
    setError("");

    try {
      await api.install(node.key, tool);
      await onAsked();
      setTool("");
    } catch (failure) {
      setError((failure as Error).message);
    }

    setPending(false);
    setConfirming(false);
  };

  return (
    <>
      <Dialog open={!confirming} onClose={onClose} title={`Tools of ${node.name}`} description="Jobs that require a tool go only to the machines that have it." className="max-w-xl">
        <div className="space-y-4">
          {node.tools?.length ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              {node.tools.map((found) => (
                <div key={found.name} className="flex justify-between gap-3">
                  <dt className="font-mono">{found.name}</dt>
                  <dd className="truncate text-secondary tabular-nums">{found.version}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-secondary">No tool found on this machine.</p>
          )}

          {!node.remote_install && <p className="text-sm text-secondary">Remote installation is not available on this machine. It was turned off there, or its system does not support it.</p>}

          {node.remote_install && choices.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <select aria-label="Tool to install" value={tool} onChange={(event) => setTool(event.target.value)} className="h-control rounded-control bg-input px-3 font-mono text-sm">
                <option value="">Choose a tool</option>
                {choices.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>

              <button type="button" disabled={!tool || busy} onClick={() => setConfirming(true)} className="h-control rounded-control border border-border px-3 text-sm disabled:opacity-50">
                Install
              </button>

              {busy && <span className="text-xs text-muted-foreground">An installation is running.</span>}
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-status-bad">
              {error}
            </p>
          )}

          {node.installs?.length ? (
            <ul className="space-y-2">
              {[...node.installs].reverse().map((asked) => (
                <History key={asked.id} install={asked} />
              ))}
            </ul>
          ) : null}
        </div>
      </Dialog>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={install}
        title={`Install ${tool} on ${node.name}?`}
        description="The machine installs it with its package manager, winget or apt, without asking anyone there. It fails if the agent lacks the rights."
        confirmLabel="Install"
        pending={pending}
      />
    </>
  );
}
