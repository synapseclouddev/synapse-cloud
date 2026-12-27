"use client";

import { Monitor, Plus } from "lucide-react";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoader } from "@/components/ui/loader";
import { api, type Node } from "@/lib/api";
import { useCluster } from "@/lib/cluster";

import { AddMachine } from "./add-machine";
import { LimitsDialog } from "./limits-dialog";
import { ClusterOverview } from "./overview";
import { NodesTable } from "./table";
import { ToolsDialog } from "./tools-dialog";

export function NodesView() {
  const { nodes, loaded, error: unreachable, refresh } = useCluster();

  const [adding, setAdding] = useState(false);
  const [target, setTarget] = useState<Node | null>(null);
  const [limited, setLimited] = useState<Node | null>(null);
  const [tooled, setTooled] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [refused, setRefused] = useState("");

  const equipped = nodes.find((node) => node.agent_id === tooled);

  const close = () => {
    setTarget(null);
    setError("");
  };

  const revoke = async (node: Node) => {
    setPending(true);
    setError("");

    try {
      await api.revoke(node.key);
      await refresh();
      close();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setPending(false);
    }
  };

  const drain = async (node: Node) => {
    setRefused("");

    try {
      await api.drain(node.key, !node.drained);
      await refresh();
    } catch (failure) {
      setRefused((failure as Error).message);
    }
  };

  const add = (
    <Button onClick={() => setAdding(true)}>
      <Plus /> Add a machine
    </Button>
  );

  return (
    <>
      <PageHeader title="Nodes" description="Computers connected to this cluster." actions={nodes.length ? add : undefined} />

      <AddMachine open={adding} onClose={() => setAdding(false)} />

      {unreachable && <p className="mb-3 text-sm text-status-bad">{unreachable}</p>}

      {refused && (
        <p role="alert" className="mb-3 text-sm text-status-bad">
          {refused}
        </p>
      )}

      {!loaded && !unreachable && <PageLoader label="Loading nodes" />}

      {loaded && (
        <>
          <ClusterOverview nodes={nodes} />

          {nodes.length ? (
            <NodesTable nodes={nodes} onRevoke={setTarget} onDrain={drain} onLimit={setLimited} onTools={(node) => setTooled(node.agent_id)} />
          ) : (
            <EmptyState icon={Monitor} title="No machine yet" text="Add a computer to this cluster to start running work." action={add} />
          )}
        </>
      )}

      {limited?.limits && <LimitsDialog key={limited.agent_id} node={{ ...limited, limits: limited.limits }} onClose={() => setLimited(null)} onSaved={refresh} />}

      {equipped && <ToolsDialog key={equipped.agent_id} node={equipped} onClose={() => setTooled("")} onAsked={refresh} />}

      <ConfirmDialog
        key={target?.agent_id}
        open={!!target}
        onClose={close}
        onConfirm={() => target && revoke(target)}
        title={`Revoke ${target?.name ?? "node"}?`}
        description="This node's key will not be able to connect again."
        confirmLabel="Revoke"
        pending={pending}
        danger
      >
        {error && <p className="text-sm text-status-bad">{error}</p>}
      </ConfirmDialog>
    </>
  );
}
