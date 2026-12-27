import { Laptop, ListChecks, Monitor, Rocket, Workflow, type LucideIcon } from "lucide-react";

import { DESKTOP } from "@/lib/desktop";

export type Destination = { href: string; label: string; short: string; icon: LucideIcon };

export const DESTINATIONS: Destination[] = [
  { href: "/dashboard/nodes", label: "Nodes", short: "Nodes", icon: Monitor },
  { href: "/dashboard/jobs", label: "Jobs", short: "Jobs", icon: ListChecks },
  { href: "/dashboard/run", label: "Run", short: "Run", icon: Rocket },
  { href: "/dashboard/workflows", label: "Workflows", short: "Workflows", icon: Workflow },
  ...(DESKTOP ? [{ href: "/dashboard/machine", label: "This machine", short: "Machine", icon: Laptop }] : []),
];

export const pageActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
