import { useState, type FormEvent } from "react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { desktop, type Machine } from "@/lib/desktop";
import { passwordProblem } from "@/lib/token";

import { RemoteInstallChoice } from "./remote-install";

type Start = (begin: () => Promise<Machine>) => Promise<void>;

function RunServer({ busy, cluster, onStart }: { busy: boolean; cluster: Machine["cluster"]; onStart: Start }) {
  const [shared, setShared] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [problem, setProblem] = useState("");
  const owned = Boolean(cluster?.email);

  const submit = (event: FormEvent) => {
    event.preventDefault();

    const owner = !owned && (!cluster || email) ? { email, password } : null;
    const found = owner ? passwordProblem(password, repeated) : "";

    setProblem(found);

    if (!found) {
      onStart(() => desktop.server(shared, owner));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Run a server</CardTitle>
      </CardHeader>

      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-secondary">
            {owned ? `Start the cluster of ${cluster?.email} on this machine.` : "Start a cluster on this machine. The owner signs in to it from other machines with this email and password."}
          </p>

          {!owned && (
            <>
              <Field label="Email" hint={cluster ? "This cluster has no owner. Leave it empty to go on without one." : undefined}>
                <Input size="lg" type="email" required={!cluster} autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
              </Field>

              <Field label="Password" hint="At least 12 characters.">
                <Input size="lg" type="password" required={!cluster} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
              </Field>

              <Field label="Repeat the password">
                <Input size="lg" type="password" required={!cluster} autoComplete="new-password" value={repeated} onChange={(event) => setRepeated(event.target.value)} />
              </Field>
            </>
          )}

          {problem && (
            <p role="alert" className="text-sm">
              {problem}
            </p>
          )}

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={shared} onChange={(event) => setShared(event.target.checked)} />
            <span>
              Let other machines on this network join
              <span className="block text-xs text-muted-foreground">The connection is not encrypted. Use it on a network you trust.</span>
            </span>
          </label>

          <Button type="submit" className="w-full" disabled={busy}>
            Run a server
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function JoinCluster({ busy, remoteInstall, onStart }: { busy: boolean; remoteInstall: boolean; onStart: Start }) {
  const [allowed, setAllowed] = useState(remoteInstall);
  const [address, setAddress] = useState("");
  const [owner, setOwner] = useState(false);
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onStart(async () => {
      await desktop.remoteInstall(allowed);

      return owner ? desktop.signIn(address, { email, password }) : desktop.join(address, token);
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Join a cluster</CardTitle>
      </CardHeader>

      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-secondary">Let this machine run tasks of a cluster. Pipelines of the cluster run on this computer with your user&apos;s permissions and no sandbox.</p>

          <Field label="Server address">
            <Input size="lg" required placeholder="http://192.168.0.10:7878" value={address} onChange={(event) => setAddress(event.target.value)} />
          </Field>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={owner} onChange={(event) => setOwner(event.target.checked)} />I own this cluster
          </label>

          {owner ? (
            <>
              <Field label="Email">
                <Input size="lg" type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} />
              </Field>

              <Field label="Password" hint="Adds this machine and opens the nodes and jobs.">
                <Input size="lg" type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
              </Field>
            </>
          ) : (
            <Field label="Token" hint="The join token only adds this machine. The admin token also opens the nodes and jobs.">
              <Input size="lg" type="password" required value={token} onChange={(event) => setToken(event.target.value)} />
            </Field>
          )}

          <RemoteInstallChoice allowed={allowed} onChange={setAllowed} />

          <Button type="submit" className="w-full" disabled={busy}>
            Join a cluster
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function Setup({ error, cluster, remoteInstall, onStart }: { error: string; cluster: Machine["cluster"]; remoteInstall: boolean; onStart: Start }) {
  const [busy, setBusy] = useState(false);

  const start: Start = async (begin) => {
    setBusy(true);
    await onStart(begin);
    setBusy(false);
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-3xl space-y-4">
        <h1 className="flex items-center gap-2 font-semibold">
          <Logo /> synapse
        </h1>

        {error && (
          <div role="alert" className="rounded-md border border-foreground px-3 py-2 text-sm text-foreground">
            {error}
          </div>
        )}

        <div className="grid items-start gap-4 md:grid-cols-2">
          <RunServer busy={busy} cluster={cluster} onStart={start} />
          <JoinCluster busy={busy} remoteInstall={remoteInstall} onStart={start} />
        </div>
      </div>
    </main>
  );
}
