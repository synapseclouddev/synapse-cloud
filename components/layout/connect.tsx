"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/loader";
import { account, api, type ClusterInfo } from "@/lib/api";
import { ClusterProvider, useCluster } from "@/lib/cluster";
import { answerAddress, local, type ConnectRequest } from "@/lib/connector";
import { useSubmit } from "@/lib/use-submit";

import { Entry } from "./entry";
import { Login } from "./login";
import { Problem } from "./problem";

function Consent({ id, request, cluster, onLeave }: { id: string; request: ConnectRequest; cluster: ClusterInfo; onLeave: () => void }) {
  const leave = (code: string) => window.location.replace(answerAddress(request.connector, id, code));
  const { busy, problem, submit } = useSubmit(async () => leave(await account.share(request.secret)));
  const name = cluster.email ?? cluster.id;

  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="text-base font-semibold">Connect {request.application} to your cluster</h1>

      <p className="text-sm text-secondary">
        <strong className="text-foreground">{request.application}</strong> will be able to run commands on the machines of{" "}
        <strong className="break-all text-foreground">{name}</strong> ({cluster.nodes} connected) without a sandbox, install tools, read results and remove machines.
      </p>

      <p className="text-sm text-secondary">
        {local(request.returnsTo) ? "The answer goes to a program on this computer." : <>You then go back to <strong className="break-all text-foreground">{request.returnsTo}</strong>.</>}{" "}
        Continue only if you started this.
      </p>

      <Problem text={problem} />

      <div className="space-y-2">
        <Button type="submit" className="h-auto min-h-control w-full py-2 break-all whitespace-normal" disabled={busy || !cluster.email}>
          Continue as {name}
        </Button>

        <Button type="button" variant="outline" className="w-full" onClick={() => leave("")}>
          Cancel
        </Button>
      </div>

      {!cluster.email && <Problem text="This cluster has no owner. Add one in Account, in the dashboard, and start again." />}

      <p className="text-xs text-muted-foreground">
        Access ends after 7 days, when you disconnect, or when you change your password.{" "}
        <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={onLeave}>
          Use another cluster
        </button>
      </p>
    </form>
  );
}

function Frame() {
  const { ready, session, denied, login, logout } = useCluster();
  const [id, setId] = useState("");
  const [request, setRequest] = useState<ConnectRequest | null>(null);
  const [cluster, setCluster] = useState<ClusterInfo | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    const found = new URLSearchParams(window.location.search).get("request") ?? "";

    setId(found);

    account
      .connectRequest(found || "none")
      .then(setRequest)
      .catch((failure: Error) => setProblem(failure.message));
  }, []);

  useEffect(() => {
    setCluster(null);

    if (!session) {
      return;
    }

    let current = true;

    api
      .cluster()
      .then((value) => current && setCluster(value))
      .catch((failure: Error) => current && setProblem(failure.message));

    return () => {
      current = false;
    };
  }, [session]);

  if (problem && (session || !request)) {
    return (
      <Entry>
        <h1 className="text-base font-semibold">This connection cannot continue</h1>
        <Problem text={problem} />
      </Entry>
    );
  }

  if (!ready || !request) {
    return <PageLoader label="Loading" />;
  }

  if (!session) {
    return <Login error={denied} onLogin={login} />;
  }

  if (!cluster) {
    return <PageLoader label="Loading" />;
  }

  return (
    <Entry>
      <Consent id={id} request={request} cluster={cluster} onLeave={logout} />
    </Entry>
  );
}

export function Connect() {
  return (
    <ClusterProvider>
      <Frame />
    </ClusterProvider>
  );
}
