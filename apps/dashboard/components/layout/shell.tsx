"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { PageLoader } from "@/components/ui/loader";
import { MachineProvider } from "@/features/desktop";
import { ClusterProvider, useCluster } from "@/lib/cluster";
import { DESKTOP } from "@/lib/desktop";

import { Login } from "./login";
import { DESTINATIONS, pageActive } from "./nav";
import { Sidebar } from "./sidebar";

function Frame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { ready, session, denied, login } = useCluster();

  useEffect(() => {
    const current = DESTINATIONS.find((item) => pageActive(pathname, item.href));

    document.title = current ? `${current.label} · synapse` : "synapse";
  }, [pathname]);

  if (!ready) {
    return <PageLoader label="Loading" />;
  }

  if (!session) {
    return <Login error={denied} onLogin={login} />;
  }

  return (
    <div className="min-h-screen bg-background md:flex">
      <Sidebar />

      <main className="min-h-screen min-w-0 md:flex-1">
        <div className="page-in w-full min-w-0 px-4 py-5 md:px-6 md:py-6 xl:px-8 xl:py-8" key={pathname}>
          {children}
        </div>
      </main>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  if (DESKTOP) {
    return (
      <MachineProvider>
        <Frame>{children}</Frame>
      </MachineProvider>
    );
  }

  return (
    <ClusterProvider>
      <Frame>{children}</Frame>
    </ClusterProvider>
  );
}
