import { ChevronDown, CircleUser, Copy, Laptop, ListChecks, LogOut, Menu, Monitor, PanelLeftClose, PanelLeftOpen, Rocket, Workflow, X } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SCALE = "[zoom:0.9] md:[zoom:0.6] lg:[zoom:0.8] xl:[zoom:0.85]";

const DESTINATIONS = [
  { label: "Nodes", short: "Nodes", icon: Monitor },
  { label: "Jobs", short: "Jobs", icon: ListChecks },
  { label: "Run", short: "Run", icon: Rocket },
  { label: "Workflows", short: "Workflows", icon: Workflow },
];

export function Heading({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-col gap-4 md:mb-6 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <p className="text-[26px] leading-8 font-semibold">{title}</p>
        {description && <p className="mt-1.5 text-[15px] text-secondary">{description}</p>}
      </div>

      {children && <div className="flex min-w-0 flex-wrap gap-2 md:shrink-0">{children}</div>}
    </div>
  );
}

export function Field({ label, value, placeholder, hint }: { label: string; value?: string; placeholder?: string; hint?: string }) {
  return (
    <div className="text-sm">
      <span className="mb-1 block text-xs text-secondary">{label}</span>
      <span className={cn("flex h-[42px] items-center truncate rounded-[7px] border border-border bg-background px-3 text-sm", !value && "text-muted-foreground")}>{value ?? placeholder}</span>
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

export function Checkbox({ checked, children }: { checked?: boolean; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <input type="checkbox" className="mt-1" checked={!!checked} readOnly />
      <span>{children}</span>
    </div>
  );
}

export function Select({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-control items-center gap-2 rounded-control border border-border bg-background px-3 text-sm", className)}>
      {children}
      <ChevronDown className="size-3.5" />
    </span>
  );
}

export function Snippet({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs text-secondary">{label}</span>
        <Copy className="size-3.5 text-secondary" strokeWidth={1.75} />
      </div>

      <pre className="rounded-md border border-border-subtle bg-background p-3 font-mono text-xs leading-5 break-all whitespace-pre-wrap">{text}</pre>
    </div>
  );
}

export function Editor({ text, className }: { text: string; className?: string }) {
  const lines = text.trimEnd().split("\n");

  return (
    <div className={cn("flex overflow-hidden bg-[#0a0a0c] font-mono text-[13px] leading-6", className)}>
      <pre className="shrink-0 border-r border-border-subtle bg-[#101012] py-2.5 pr-3 pl-6 text-right text-[#6b6b73]">{lines.map((_, index) => index + 1).join("\n")}</pre>
      <pre className="min-w-0 overflow-hidden px-4 py-2.5">
        {lines.map((line, index) => {
          const [, indent, key, rest] = /^(\s*(?:- )?)([\w-]+:)?(.*)$/.exec(line)!;

          return (
            <span key={index} className="block">
              {indent}
              {key && <span className="text-[#60a5fa]">{key}</span>}
              {rest || (!key && " ")}
            </span>
          );
        })}
      </pre>
    </div>
  );
}

export function DialogMock({ behind, title, description, confirm, className, children }: { behind: ReactNode; title: string; description: string; confirm?: string; className?: string; children: ReactNode }) {
  return (
    <div className="relative min-h-[560px] overflow-hidden">
      <div className="absolute inset-0 isolate overflow-hidden">{behind}</div>

      <div className="mock-app absolute inset-0 flex items-center justify-center bg-background/80 p-4 text-foreground">
        <div className={cn("flex w-full max-w-md flex-col rounded-lg border border-border bg-surface", className)}>
          <div className="flex items-start justify-between gap-3 px-4 pt-4">
            <div className="min-w-0">
              <p className="text-base leading-6 font-semibold">{title}</p>
              <p className="mt-1 text-sm text-secondary">{description}</p>
            </div>

            <X className="mt-1 size-4 shrink-0 text-secondary" />
          </div>

          <div className="space-y-4 px-4 py-4">{children}</div>

          {confirm && (
            <div className="flex justify-end gap-2 border-t border-border px-4 py-3">
              <Button variant="ghost" className="h-9">
                Cancel
              </Button>
              <Button className="h-9">{confirm}</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AppFrame({ active, desktop, flush, children }: { active: string; desktop?: boolean; flush?: boolean; children: ReactNode }) {
  const destinations = desktop ? [...DESTINATIONS, { label: "This machine", short: "Machine", icon: Laptop }] : DESTINATIONS;
  const item = "flex h-10 w-14 items-center justify-center rounded-lg text-sm xl:w-full xl:justify-start xl:gap-3 xl:px-3";

  const actions = [
    { label: "Account", icon: CircleUser },
    { label: desktop ? "Disconnect" : "Sign out", icon: LogOut },
  ];

  return (
    <div className={cn("mock-app bg-background text-foreground", SCALE)}>
      <div className="flex h-14 items-center gap-2.5 border-b border-border bg-sidebar px-1.5 md:hidden">
        <span className="flex size-11 items-center justify-center text-secondary">
          <Menu className="size-[18px]" strokeWidth={1.75} />
        </span>
        <Logo />
        <span className="text-[15px] font-semibold">synapse</span>

        <span className="ml-auto flex items-center gap-2 px-3 py-1 text-xs text-secondary">
          <span className="size-2 rounded-full bg-status-ok" />
          Connected
        </span>
      </div>

      <div className="flex min-h-[640px]">
        <div className="hidden w-[72px] shrink-0 flex-col items-center border-r border-border bg-sidebar py-3.5 md:flex xl:w-[232px] xl:items-stretch xl:px-3">
          <div className="flex h-10 items-center gap-2.5 px-1.5">
            <Logo className="size-6" />
            <span className="hidden text-[15px] font-semibold xl:block">synapse</span>
          </div>

          <div className="mt-3.5 flex flex-col items-center gap-1.5 py-0.5 xl:items-stretch xl:gap-0.5">
            <div className="hidden px-3 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase xl:block">Cluster</div>

            {destinations.map(({ label, short, icon: Icon }) => (
              <span key={label} className={cn(item, "h-[52px] flex-col gap-1.5 xl:h-10 xl:flex-row", label === active ? "bg-surface-selected text-foreground" : "text-secondary")}>
                <Icon className="size-5 shrink-0 xl:size-[18px]" strokeWidth={1.75} />
                <span className="text-[10px] leading-none xl:hidden">{short}</span>
                <span className="hidden xl:block">{label}</span>
              </span>
            ))}
          </div>

          <div className="mt-6 flex flex-col items-center gap-1.5 border-t border-border pt-3 text-secondary xl:items-stretch">
            <span className="flex items-center gap-2 px-3 py-1 text-xs">
              <span className="size-2 rounded-full bg-status-ok" />
              <span className="hidden xl:block">Connected</span>
            </span>

            <span className={item}>
              <PanelLeftOpen className="size-[18px] xl:hidden" strokeWidth={1.75} />
              <PanelLeftClose className="hidden size-[18px] xl:block" strokeWidth={1.75} />
              <span className="hidden xl:block">Collapse</span>
            </span>

            {actions.map(({ label, icon: Icon }) => (
              <span key={label} className={item}>
                <Icon className="size-[18px]" strokeWidth={1.75} />
                <span className="hidden xl:block">{label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className={cn("min-w-0 flex-1", !flush && "px-4 py-5 md:px-6 md:py-6 xl:p-8")}>{children}</div>
      </div>
    </div>
  );
}
