"use client";

import { CircleUser, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Logo } from "@/components/logo";
import { Tooltip } from "@/components/ui/tooltip";
import { useCluster } from "@/lib/cluster";
import { DESKTOP } from "@/lib/desktop";
import { cn } from "@/lib/utils";

import { AccountDialog } from "./account";
import { DESTINATIONS, pageActive } from "./nav";

const STORAGE = "synapse-rail";
const SHORTCUT = "[";
const LEAVE = DESKTOP ? "Disconnect" : "Sign out";
const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground";
const idle = "text-secondary hover:bg-surface-hover hover:text-foreground";

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

function useRail() {
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    setExpanded(localStorage.getItem(STORAGE) !== "collapsed");
  }, []);

  const toggle = useCallback(() => {
    setExpanded((value) => {
      localStorage.setItem(STORAGE, value ? "collapsed" : "expanded");
      return !value;
    });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== SHORTCUT || event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) {
        return;
      }

      toggle();
    };

    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [toggle]);

  return { expanded, toggle };
}

function Connection({ error, compact }: { error: string; compact?: boolean }) {
  const label = error || "Connected";

  return (
    <span role="status" title={label} className={cn("flex items-center gap-2 text-xs", compact ? "justify-center py-1" : "px-3 py-1", error ? "text-status-bad" : "text-secondary")}>
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", error ? "bg-status-bad" : "bg-status-ok")} />
      <span className={compact ? "sr-only" : "truncate"}>{label}</span>
    </span>
  );
}

function useDrawer(pathname: string) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return { open, setOpen };
}

export function Sidebar() {
  const pathname = usePathname();
  const { error, logout } = useCluster();
  const { expanded, toggle } = useRail();
  const drawer = useDrawer(pathname);
  const [account, setAccount] = useState(false);

  const item = cn("relative flex shrink-0 items-center rounded-lg transition-colors", focus, expanded ? "h-10 w-full gap-3 px-3 text-sm" : "h-10 w-14 justify-center");
  const Toggle = expanded ? PanelLeftClose : PanelLeftOpen;

  return (
    <>
      <div className="sticky top-0 hidden h-screen shrink-0 self-start md:flex">
        <div
          className={cn(
            "flex flex-col border-r border-border bg-sidebar py-3.5 transition-[width] duration-200 ease-out motion-reduce:transition-none",
            expanded ? "w-[232px] items-stretch px-3" : "w-[72px] items-center",
          )}
        >
          <div className="flex h-10 items-center gap-2.5 px-1.5">
            <Logo className="size-6" />
            {expanded && <span className="text-[15px] font-semibold">synapse</span>}
          </div>

          <nav aria-label="Main" className={cn("mt-3.5 flex min-h-0 flex-1 flex-col overflow-y-auto py-0.5", expanded ? "gap-0.5" : "items-center gap-1.5")}>
            {expanded && <div className="px-3 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Cluster</div>}

            {DESTINATIONS.map(({ href, label, short, icon: Icon }) => {
              const active = pageActive(pathname, href);

              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={expanded ? undefined : label}
                  aria-current={active ? "page" : undefined}
                  className={cn(item, !expanded && "h-[52px] flex-col gap-1.5", active ? "bg-surface-selected text-foreground" : idle)}
                >
                  <Icon className={expanded ? "size-[18px] shrink-0" : "size-5"} strokeWidth={1.75} aria-hidden="true" />
                  {expanded ? <span className="flex-1 truncate">{label}</span> : <span className="text-[10px] leading-none">{short}</span>}
                </Link>
              );
            })}
          </nav>

          <div className={cn("mt-3.5 flex flex-col gap-1.5 border-t border-border pt-3", !expanded && "items-center")}>
            <Connection error={error} compact={!expanded} />

            <Tooltip label={expanded ? "Collapse menu" : "Expand menu"} shortcut={SHORTCUT} className={expanded ? "flex" : undefined}>
              <button type="button" aria-expanded={expanded} onClick={toggle} className={cn(item, idle)}>
                <Toggle className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {expanded && <span className="flex-1 text-left">Collapse</span>}
              </button>
            </Tooltip>

            <button type="button" title="Account" aria-label="Account" onClick={() => setAccount(true)} className={cn(item, idle)}>
              <CircleUser className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {expanded && <span className="flex-1 text-left">Account</span>}
            </button>

            <button type="button" title={LEAVE} aria-label={LEAVE} onClick={logout} className={cn(item, idle)}>
              <LogOut className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {expanded && <span className="flex-1 text-left">{LEAVE}</span>}
            </button>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-30 flex h-14 items-center gap-2.5 border-b border-border bg-sidebar px-1.5 md:hidden">
        <button type="button" aria-label="Open menu" aria-expanded={drawer.open} onClick={() => drawer.setOpen(true)} className={cn("flex size-11 items-center justify-center rounded-lg", idle, focus)}>
          <Menu className="size-[18px]" strokeWidth={1.75} />
        </button>
        <Logo />
        <span className="text-[15px] font-semibold">synapse</span>
        <span className="ml-auto">
          <Connection error={error} />
        </span>
      </header>

      {account && <AccountDialog onClose={() => setAccount(false)} onEnded={() => setAccount(false)} />}

      {drawer.open && (
        <div className="fixed inset-0 z-40 bg-background/80 md:hidden" onClick={() => drawer.setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Menu" className="flex h-full w-[260px] flex-col border-r border-border bg-sidebar p-3" onClick={(event) => event.stopPropagation()}>
            <div className="flex h-10 items-center justify-between pl-1.5">
              <span className="flex items-center gap-2.5 text-[15px] font-semibold">
                <Logo className="size-6" />
                synapse
              </span>

              <button type="button" autoFocus aria-label="Close menu" onClick={() => drawer.setOpen(false)} className={cn("flex size-10 items-center justify-center rounded-lg", idle, focus)}>
                <X className="size-[18px]" strokeWidth={1.75} />
              </button>
            </div>

            <nav aria-label="Main" className="mt-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
              {DESTINATIONS.map(({ href, label, icon: Icon }) => {
                const active = pageActive(pathname, href);

                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => drawer.setOpen(false)}
                    className={cn("flex h-11 items-center gap-3 rounded-lg px-3 text-sm", focus, active ? "bg-surface-selected text-foreground" : idle)}
                  >
                    <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    {label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex flex-col gap-1.5 border-t border-border pt-3">
              <button
                type="button"
                onClick={() => {
                  drawer.setOpen(false);
                  setAccount(true);
                }}
                className={cn("flex h-11 items-center gap-3 rounded-lg px-3 text-sm", idle, focus)}
              >
                <CircleUser className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                Account
              </button>

              <button type="button" onClick={logout} className={cn("flex h-11 items-center gap-3 rounded-lg px-3 text-sm", idle, focus)}>
                <LogOut className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {LEAVE}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
