import { useEffect, useState } from "react";

import { Dialog } from "@/components/ui/dialog";
import { Snippet } from "@/components/ui/snippet";
import { api } from "@/lib/api";

const INSTALL = "cargo install --locked --git https://github.com/synapseclouddev/synapse synapse-cli";

interface Target {
  servers: string[];
  join: string;
}

async function address() {
  const response = await fetch("/config");

  if (!response.ok) {
    throw new Error(`the dashboard answered ${response.status}`);
  }

  return response.json();
}

async function load(): Promise<Target> {
  const [config, cluster] = await Promise.all([address(), api.cluster()]);

  return { servers: config.servers ?? [config.server], join: cluster.join_token };
}

export function AddMachine({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      return;
    }

    setError("");
    load()
      .then(setTarget)
      .catch((failure: Error) => setError(failure.message));
  }, [open]);

  const commands = target?.servers.map((server) => `synapse agent --server ${server} --token ${target.join}`);

  return (
    <Dialog open={open} onClose={onClose} title="Add a machine" description="Run these on the computer that will do the work." className="max-w-xl">
      <div className="space-y-4">
        <Snippet label="Install (needs Rust)" text={INSTALL} />

        {commands?.map((command) => (
          <Snippet key={command} label="Agent command" text={command} />
        ))}

        {commands?.length === 0 && (
          <p className="text-sm text-secondary">
            Other machines cannot reach this server. Check that it lets them join and that this machine is on a local network.
          </p>
        )}

        <p className="text-sm text-status-warn">
          Whoever has the admin token can run any command on that machine, without a sandbox.
        </p>

        <p className="text-sm text-secondary">
          You can ask that machine to install missing tools from here. This is allowed by default: add <span className="font-mono">--no-remote-install</span> to the command to refuse it.
        </p>

        {target && <Snippet label="Join token" text={target.join} />}

        <p className="text-xs text-muted-foreground">The join token only adds machines. It cannot read results or send work.</p>

        {error && <p className="text-sm text-status-bad">{error}</p>}
      </div>
    </Dialog>
  );
}
