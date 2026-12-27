import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Snippet } from "@/components/ui/snippet";
import { account } from "@/lib/api";
import { createToken, passwordProblem, tokenProblem } from "@/lib/token";
import { useSubmit } from "@/lib/use-submit";

import { Entry } from "./entry";
import { EmailField, NewPasswordFields, PasswordField } from "./fields";
import { Legal } from "./legal";
import { Problem } from "./problem";

type View = "sign-in" | "token" | "create" | "forgot";
type Open = (view: View) => void;
type Login = (value: string) => void;

const link = "text-sm text-secondary underline underline-offset-4 hover:text-foreground";

function SignIn({ error, onLogin, onOpen }: { error: string; onLogin: Login; onOpen: Open }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, problem, submit } = useSubmit(async () => onLogin(await account.signIn({ email, password })));

  return (
    <>
      <form onSubmit={submit} className="space-y-3">
        <EmailField value={email} onChange={setEmail} />
        <PasswordField value={password} onChange={setPassword} />
        <Problem text={problem || error} />

        <Button type="submit" className="w-full" disabled={busy}>
          Sign in
        </Button>
      </form>

      <div className="flex justify-between">
        <button type="button" className={link} onClick={() => onOpen("forgot")}>
          Forgot the password?
        </button>

        <button type="button" className={link} onClick={() => onOpen("token")}>
          Use an admin token
        </button>
      </div>

      <div className="space-y-3 border-t border-border-subtle pt-4">
        <p className="text-sm text-secondary">No cluster yet? Create one with your email.</p>

        <Button variant="outline" className="w-full" onClick={() => onOpen("create")}>
          Create a cluster
        </Button>
      </div>
    </>
  );
}

function TokenSignIn({ onLogin, onOpen }: { onLogin: Login; onOpen: Open }) {
  const [value, setValue] = useState("");
  const { problem, submit } = useSubmit(
    async () => onLogin(value.trim()),
    () => tokenProblem(value.trim()),
  );

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Admin token">
        <Input size="lg" type="password" required autoFocus value={value} onChange={(event) => setValue(event.target.value)} />
      </Field>

      <Problem text={problem} />

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => onOpen("sign-in")}>
          Back
        </Button>

        <Button type="submit" className="flex-1">
          Sign in
        </Button>
      </div>
    </form>
  );
}

function Create({ onLogin, onOpen }: { onLogin: Login; onOpen: Open }) {
  const [token] = useState(createToken);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [created, setCreated] = useState(false);

  const create = useSubmit(
    async () => {
      await account.create(token, { email, password });
      setCreated(true);
    },
    () => passwordProblem(password, repeated),
  );

  const enter = useSubmit(async () => onLogin(await account.signIn({ email, password })));

  if (created) {
    return (
      <form onSubmit={enter.submit} className="space-y-4">
        <div>
          <h1 className="text-base font-semibold">Your cluster is ready</h1>
          <p className="mt-1 text-sm text-secondary">
            Sign in here with your email and password. Scripts and the command line can use this admin token. It is shown once and controls the whole cluster, so keep it in a password manager.
          </p>
        </div>

        <Snippet label="Admin token" text={token} />
        <Problem text={enter.problem} />

        <Button type="submit" className="w-full" disabled={enter.busy}>
          Open my cluster
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={create.submit} className="space-y-3">
      <h1 className="text-base font-semibold">Create a cluster</h1>

      <EmailField value={email} onChange={setEmail} />
      <NewPasswordFields password={{ value: password, onChange: setPassword }} repeated={{ value: repeated, onChange: setRepeated }} />
      <Problem text={create.problem} />

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => onOpen("sign-in")}>
          Back
        </Button>

        <Button type="submit" className="flex-1" disabled={create.busy}>
          Create a cluster
        </Button>
      </div>
    </form>
  );
}

function Forgot({ onOpen }: { onOpen: Open }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, problem, submit } = useSubmit(async () => {
    await account.forgot(email);
    setSent(true);
  });

  if (sent) {
    return (
      <div className="space-y-4">
        <p role="status" className="text-sm text-secondary">
          If this email owns a cluster, a link to choose a new password is on its way. It works once and for 30 minutes.
        </p>

        <Button variant="outline" className="w-full" onClick={() => onOpen("sign-in")}>
          Back
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <h1 className="text-base font-semibold">Reset the password</h1>

      <EmailField value={email} onChange={setEmail} />
      <Problem text={problem} />

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => onOpen("sign-in")}>
          Back
        </Button>

        <Button type="submit" className="flex-1" disabled={busy}>
          Send the link
        </Button>
      </div>
    </form>
  );
}

export function Login({ error, onLogin }: { error: string; onLogin: Login }) {
  const [view, setView] = useState<View>("sign-in");

  return (
    <Entry>
      {view === "sign-in" && <SignIn error={error} onLogin={onLogin} onOpen={setView} />}
      {view === "token" && <TokenSignIn onLogin={onLogin} onOpen={setView} />}
      {view === "create" && <Create onLogin={onLogin} onOpen={setView} />}
      {view === "forgot" && <Forgot onOpen={setView} />}

      <Legal />
    </Entry>
  );
}
