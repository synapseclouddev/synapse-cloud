"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { account, api, token, Unauthorized, type Node } from "@/lib/api";
import { DESKTOP } from "@/lib/desktop";
import { SESSION_PREFIX } from "@/lib/token";
import { poll } from "@/lib/use-poll";

interface Cluster {
  ready: boolean;
  loaded: boolean;
  session: string;
  nodes: Node[];
  error: string;
  denied: string;
  refresh: () => Promise<void>;
  login: (value: string) => void;
  logout: () => void;
}

const Context = createContext<Cluster | null>(null);

export function ClusterProvider({ children, onLeave }: { children: ReactNode; onLeave?: (reason: string) => void }) {
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [session, setSession] = useState("");
  const [nodes, setNodes] = useState<Node[]>([]);
  const [error, setError] = useState("");
  const [denied, setDenied] = useState("");

  const end = useCallback(
    (reason: string) => {
      token.clear();
      setSession("");
      setNodes([]);
      setLoaded(false);
      onLeave?.(reason);
    },
    [onLeave],
  );

  const logout = useCallback(() => {
    const current = token.get();

    if (!DESKTOP && current.startsWith(SESSION_PREFIX)) {
      account.signOut(current).catch(() => {});
    }

    end("");
  }, [end]);

  const login = useCallback((value: string) => {
    token.set(value);
    setDenied("");
    setSession(value);
  }, []);

  const refresh = useCallback(async () => {
    const current = token.get();

    try {
      const nextNodes = await api.nodes();

      if (token.get() !== current) {
        return;
      }

      setNodes(nextNodes);
      setLoaded(true);
      setError("");
    } catch (failure) {
      if (token.get() !== current) {
        return;
      }

      if (failure instanceof Unauthorized) {
        setDenied(failure.message);
        end(failure.message);
        return;
      }

      setError("server unreachable");
    }
  }, [end]);

  useEffect(() => {
    setSession(token.get());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!session) {
      return;
    }

    return poll(async () => {
      await refresh();

      return true;
    }, 5000);
  }, [session, refresh]);

  return (
    <Context.Provider value={{ ready, loaded, session, nodes, error, denied, refresh, login, logout }}>{children}</Context.Provider>
  );
}

export function useCluster() {
  const cluster = useContext(Context);

  if (!cluster) {
    throw new Error("useCluster requires ClusterProvider");
  }

  return cluster;
}
