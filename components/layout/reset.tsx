"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { account } from "@/lib/api";
import { passwordProblem } from "@/lib/token";
import { useSubmit } from "@/lib/use-submit";

import { Entry } from "./entry";
import { NewPasswordFields } from "./fields";
import { Problem } from "./problem";

export function Reset() {
  const [recovery, setRecovery] = useState("");
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const found = window.location.hash.slice(1);

    if (found) {
      setRecovery(found);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const { busy, problem, submit } = useSubmit(
    async () => {
      await account.reset(recovery, password);
      setDone(true);
    },
    () => (recovery ? passwordProblem(password, repeated) : "Open the link of the email again."),
  );

  if (done) {
    return (
      <Entry>
        <p role="status" className="text-sm text-secondary">
          Your password was changed and every session ended.
        </p>

        <Button className="w-full" onClick={() => window.location.assign("/dashboard/nodes")}>
          Sign in
        </Button>
      </Entry>
    );
  }

  return (
    <Entry>
      <form onSubmit={submit} className="space-y-3">
        <h1 className="text-base font-semibold">Choose a new password</h1>

        <NewPasswordFields password={{ value: password, onChange: setPassword }} repeated={{ value: repeated, onChange: setRepeated }} />
        <Problem text={problem} />

        <Button type="submit" className="w-full" disabled={busy}>
          Change the password
        </Button>
      </form>
    </Entry>
  );
}
