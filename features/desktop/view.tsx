"use client";

import { PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Snippet } from "@/components/ui/snippet";
import { cn } from "@/lib/utils";
import { desktop, type Machine } from "@/lib/desktop";

import { DockerCard } from "./docker";
import { useMachine } from "./provider";
import { RemoteInstallChoice } from "./remote-install";

function connection({ mode, error, agent }: Machine) {
  if (mode === "server") {
    return error ? { good: false, label: error } : { good: true, label: "Server running" };
  }

  if (!agent?.joined) {
    return { good: false, label: agent?.message || "Connecting" };
  }

  return agent.message ? { good: false, label: agent.message } : { good: true, label: "Connected" };
}

export function MachineView() {
  const { machine, leave } = useMachine();
  const { agent, addresses, mode, shared, token } = machine;
  const { good, label } = connection(machine);

  return (
    <>
      <PageHeader
        title="This machine"
        description={mode === "server" ? "Runs a server while the app is open." : "Runs tasks of a cluster while the app is open."}
        actions={
          <Button variant="outline" onClick={() => leave("")}>
            {mode === "server" ? "Stop the server" : "Leave the cluster"}
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4">
          <p role="status" className="flex items-center gap-2 text-sm">
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", good ? "bg-status-ok" : "bg-status-bad")} />
            <span className="min-w-0 break-words">{label}</span>
          </p>

          {mode === "agent" && <p className="text-sm text-secondary">Pipelines of the cluster run on this computer with your user&apos;s permissions and no sandbox.</p>}

          {addresses.map((address) => (
            <Snippet key={address} label="Server address" text={address} />
          ))}

          {mode === "server" && shared && addresses.length === 0 && (
            <p className="text-sm text-secondary">No local network address found. Connect this machine to a network to let others join.</p>
          )}

          {agent && (
            <dl className="grid grid-cols-3 gap-4 text-sm">
              {([["Running", agent.running], ["Completed", agent.completed], ["Failed", agent.failed]] as const).map(([name, value]) => (
                <div key={name}>
                  <dt className="text-xs text-secondary">{name}</dt>
                  <dd className="text-lg font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {mode === "server" && !shared && (
            <p className="text-sm text-secondary">Only this machine reaches the server. Stop it and start again to let other machines join.</p>
          )}

          {mode === "server" && token && (
            <div className="flex flex-wrap items-center gap-3">
              <CopyButton text={token} label="Copy admin token" />
              <span className="text-xs text-muted-foreground">Use it with the command line. Whoever has it controls the cluster.</span>
            </div>
          )}

          {mode === "agent" && <RemoteInstallChoice allowed={machine.remote_install} onChange={(allowed) => void desktop.remoteInstall(allowed)} />}

          {!token && <p className="text-sm text-secondary">Leave and join again with the email and password of the owner, or with the admin token, to see the nodes and jobs here.</p>}
        </CardContent>
      </Card>

      {mode === "agent" && <DockerCard />}
    </>
  );
}
