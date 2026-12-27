import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { account, api, token, type ClusterInfo } from "@/lib/api";
import { passwordProblem, SESSION_PREFIX } from "@/lib/token";
import { useSubmit } from "@/lib/use-submit";

import { EmailField, NewPasswordFields, PasswordField } from "./fields";
import { Problem } from "./problem";

function AccountForm({ cluster, onDone }: { cluster: ClusterInfo; onDone: (message: string) => void }) {
  const [email, setEmail] = useState("");
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const owned = Boolean(cluster.email);

  const { busy, problem, submit } = useSubmit(
    async () => {
      if (!owned) {
        await account.create(token.get(), { email, password });
        onDone("The cluster has an owner. You can sign in with this email and password.");
        return;
      }

      await account.change(current, password);
      onDone("The password was changed and every session ended.");
    },
    () => passwordProblem(password, repeated),
  );

  return (
    <form onSubmit={submit} className="space-y-3">
      {owned ? <PasswordField label="Current password" value={current} onChange={setCurrent} /> : <EmailField value={email} onChange={setEmail} />}

      <NewPasswordFields password={{ value: password, onChange: setPassword }} repeated={{ value: repeated, onChange: setRepeated }} />
      <Problem text={problem} />

      <Button type="submit" className="w-full" disabled={busy}>
        {owned ? "Change the password" : "Add the owner"}
      </Button>
    </form>
  );
}

export function AccountDialog({ onClose, onEnded }: { onClose: () => void; onEnded: () => void }) {
  const [cluster, setCluster] = useState<ClusterInfo | null>(null);
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    api
      .cluster()
      .then(setCluster)
      .catch((failure: Error) => setProblem(failure.message));
  }, []);

  const finish = (message: string) => {
    if (token.get().startsWith(SESSION_PREFIX)) {
      onEnded();
      return;
    }

    setDone(message);
  };

  return (
    <Dialog open onClose={onClose} title="Account" description={cluster && (cluster.email ?? "This cluster has no owner. Add one to sign in with an email and a password.")}>
      <Problem text={problem} />

      {done ? (
        <p role="status" className="text-sm text-secondary">
          {done}
        </p>
      ) : (
        cluster && <AccountForm cluster={cluster} onDone={finish} />
      )}
    </Dialog>
  );
}
