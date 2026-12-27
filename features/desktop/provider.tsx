"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { PageLoader } from "@/components/ui/loader";
import { token } from "@/lib/api";
import { ClusterProvider } from "@/lib/cluster";
import { desktop, type Machine } from "@/lib/desktop";

import { Setup } from "./setup";
import { MachineView } from "./view";

const POLL_MS = 2000;

interface Control {
  machine: Machine;
  leave: (reason: string) => void;
}

const Context = createContext<Control | null>(null);

export function MachineProvider({ children }: { children: ReactNode }) {
  const [machine, setMachine] = useState<Machine | null>(null);
  const [problem, setProblem] = useState("");
  const [failed, setFailed] = useState("");
  const turn = useRef(0);
  const signedIn = useRef(false);

  const apply = useCallback((next: Machine) => {
    turn.current += 1;
    token.set(next.token ?? "");
    signedIn.current = next.signed_in;
    setFailed("");
    setMachine(next);
  }, []);

  const refresh = useCallback(async () => {
    const started = turn.current;

    try {
      const next = await desktop.state();

      if (turn.current === started) {
        apply(next);
      }
    } catch (failure) {
      setProblem((failure as Error).message);
      setFailed((failure as Error).message);
    }
  }, [apply]);

  useEffect(() => {
    refresh();

    const timer = setInterval(refresh, POLL_MS);

    return () => clearInterval(timer);
  }, [refresh]);

  const leave = useCallback(
    (reason: string) => {
      turn.current += 1;
      setMachine(null);
      setProblem(reason);

      const ended = reason && signedIn.current;

      (ended ? desktop.signOut() : desktop.leave())
        .then(apply)
        .catch((failure: Error) => {
          setProblem(failure.message);
          setFailed(failure.message);
        });
    },
    [apply],
  );

  const start = useCallback(
    async (begin: () => Promise<Machine>) => {
      turn.current += 1;
      setProblem("");

      try {
        apply(await begin());
      } catch (failure) {
        setProblem((failure as Error).message);
      }
    },
    [apply],
  );

  if (!machine && failed) {
    return (
      <main role="alert" className="mx-auto w-full max-w-3xl px-4 py-8 text-sm">
        <p className="text-status-bad">{failed}</p>
        <p className="mt-2 text-secondary">Trying again…</p>
      </main>
    );
  }

  if (!machine) {
    return <PageLoader label="Loading" />;
  }

  if (!machine.mode) {
    return <Setup error={problem || machine.error} cluster={machine.cluster} remoteInstall={machine.remote_install} onStart={start} />;
  }

  return (
    <Context.Provider value={{ machine, leave }}>
      {machine.token ? (
        <ClusterProvider key={machine.token} onLeave={leave}>
          {children}
        </ClusterProvider>
      ) : (
        <main className="mx-auto w-full max-w-3xl px-4 py-8">
          <MachineView />
        </main>
      )}
    </Context.Provider>
  );
}

export function useMachine() {
  const control = useContext(Context);

  if (!control) {
    throw new Error("useMachine requires MachineProvider");
  }

  return control;
}
