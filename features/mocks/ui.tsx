import { CircleCheck, CircleX, Clock, Laptop, LoaderCircle, Copy, LogOut, ListChecks, Menu, Monitor, PanelLeftClose, Rocket, Workflow } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

const STATUSES = {
  running: { label: "Running", icon: LoaderCircle, tone: "text-status-run" },
  done: { label: "Done", icon: CircleCheck, tone: "text-status-ok" },
  failed: { label: "Failed", icon: CircleX, tone: "text-status-bad" },
  queued: { label: "Queued", icon: Clock, tone: "text-secondary" },
};

export type State = keyof typeof STATUSES;

export function Status({ value, className }: { value: State; className?: string }) {
  const { label, icon: Icon, tone } = STATUSES[value];

  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", tone, className)}>
      <Icon className="size-4 shrink-0" strokeWidth={1.75} />
      {label}
    </span>
  );
}

const DESTINATIONS = [
  { label: "Nodes", icon: Monitor },
  { label: "Jobs", icon: ListChecks },
  { label: "Run", icon: Rocket },
  { label: "Workflows", icon: Workflow },
];

export function Btn({ children, variant = "default", className }: { children: ReactNode; variant?: "default" | "outline"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-control shrink-0 items-center justify-center gap-2 rounded-control px-3.5 text-sm font-medium whitespace-nowrap [&_svg]:size-4",
        variant === "default" ? "bg-primary text-primary-foreground" : "border border-border text-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Field({ label, value, placeholder, hint, unit, mono }: { label: string; value?: string; placeholder?: string; hint?: string; unit?: string; mono?: boolean }) {
  return (
    <div className="min-w-0 text-sm">
      <span className="mb-1 block text-[13px] text-secondary">{label}</span>

      <span className="relative flex h-control items-center rounded-control border border-border bg-input px-3">
        <span className={cn("truncate", mono && "font-mono", !value && "text-muted-foreground")}>{value ?? placeholder}</span>
        {unit && <span className="absolute right-2 rounded bg-surface-selected px-2 py-0.5 text-xs text-secondary">{unit}</span>}
      </span>

      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

export function CopyIcon() {
  return <Copy className="size-4 shrink-0 text-secondary" />;
}

export function AppFrame({ active, desktop, children }: { active: string; desktop?: boolean; children: ReactNode }) {
  const destinations = desktop ? [...DESTINATIONS, { label: "This machine", icon: Laptop }] : DESTINATIONS;
  const leave = desktop ? "Disconnect" : "Sign out";
  const item = "flex h-10 items-center gap-3 rounded-lg px-3 text-sm";

  return (
    <div className="mock-app @container bg-background text-foreground">
      <div className="flex h-14 items-center gap-3 border-b border-border bg-sidebar px-4 @3xl:hidden">
        <Menu className="size-[18px] text-secondary" strokeWidth={1.75} />
        <Logo />
        <span className="text-[15px] font-semibold">synapse</span>

        <span className="ml-auto flex items-center gap-2 text-xs text-secondary">
          <span className="size-2 rounded-full bg-status-ok" />
          Connected
        </span>
      </div>

      <div className="flex">
        <div className="hidden w-[208px] shrink-0 flex-col border-r border-border bg-sidebar px-3 py-3.5 @3xl:flex">
          <div className="flex h-10 items-center gap-2.5 px-1.5">
            <Logo className="size-6" />
            <span className="text-[15px] font-semibold">synapse</span>
          </div>

          <div className="mt-3.5 flex flex-1 flex-col gap-0.5">
            <div className="px-3 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Cluster</div>

            {destinations.map(({ label, icon: Icon }) => (
              <span key={label} className={cn(item, label === active ? "bg-surface-selected text-foreground" : "text-secondary")}>
                <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
                {label}
              </span>
            ))}
          </div>

          <div className="mt-3.5 flex flex-col gap-1.5 border-t border-border pt-3">
            <span className="flex items-center gap-2 px-3 py-1 text-xs text-secondary">
              <span className="size-2 rounded-full bg-status-ok" />
              Connected
            </span>

            <span className={cn(item, "text-secondary")}>
              <PanelLeftClose className="size-[18px]" strokeWidth={1.75} />
              Collapse
            </span>

            <span className={cn(item, "text-secondary")}>
              <LogOut className="size-[18px]" strokeWidth={1.75} />
              {leave}
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1 px-4 py-5 @3xl:px-6 @3xl:py-6">{children}</div>
      </div>
    </div>
  );
}
