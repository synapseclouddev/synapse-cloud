import type { Owner } from "@/lib/api";

export const DESKTOP = process.env.NEXT_PUBLIC_DESKTOP === "1";

export interface Machine {
  mode: "server" | "agent" | null;
  cluster: { email: string | null } | null;
  signed_in: boolean;
  addresses: string[];
  shared: boolean;
  remote_install: boolean;
  token: string | null;
  error: string;
  agent: { joined: boolean; running: number; completed: number; failed: number; message: string } | null;
}

export interface Docker {
  supported: boolean;
  os: string;
  state: "missing" | "stopped" | "running";
  action: "install" | "start" | null;
}

declare global {
  interface Window {
    __SYNAPSE_DESKTOP__?: string;
  }
}

async function call<T = Machine>(path: string, body?: object): Promise<T> {
  const response = await fetch(`/desktop/${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-Synapse-Desktop": window.__SYNAPSE_DESKTOP__ ?? "" },
    body: body && JSON.stringify(body),
  });

  if (!response.ok) {
    const failure = await response.json().catch(() => null);

    throw new Error(failure?.detail ?? `the app answered ${response.status}`);
  }

  return response.json();
}

export const desktop = {
  state: () => call("state"),
  server: (shared: boolean, owner: Owner | null) => call("server", { shared, owner }),
  signIn: (address: string, owner: Owner) => call("sign-in", { address, owner }),
  signOut: () => call("sign-out", {}),
  join: (address: string, token: string) => call("join", { address, token }),
  leave: () => call("leave", {}),
  remoteInstall: (allowed: boolean) => call("remote-install", { allowed }),
  docker: () => call<Docker>("docker"),
  dockerAction: (action: NonNullable<Docker["action"]>) => call<Docker>("docker", { action }),
};
