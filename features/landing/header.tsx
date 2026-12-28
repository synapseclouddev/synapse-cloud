"use client";

import { ArrowUpRight, Menu as MenuIcon, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { button } from "@/components/marketing/button";
import { REPO } from "@/lib/docs";
import { cn } from "@/lib/utils";

const link = "flex h-11 items-center gap-1 rounded-md px-3 text-[15px] leading-none text-secondary transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground";

function Links({ onClick }: { onClick?: () => void }) {
  return (
    <>
      <Link href="/#product" onClick={onClick} className={link}>Product</Link>
      <Link href="/#how" onClick={onClick} className={link}>How it works</Link>
      <Link href="/#faq" onClick={onClick} className={link}>FAQ</Link>
      <Link href="/#download" onClick={onClick} className={link}>Download</Link>
      <Link href="/docs" onClick={onClick} className={link}>Docs</Link>
      <Link href="/dashboard" prefetch={false} onClick={onClick} className={link}>Dashboard</Link>
      <a href={REPO} target="_blank" rel="noopener noreferrer" onClick={onClick} className={link}>GitHub <ArrowUpRight aria-hidden className="size-4" strokeWidth={1.75} /></a>
    </>
  );
}

export function LandingHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);

    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background">
      <div className="page flex h-[var(--header-height)] items-center">
        <Link href="/" className="flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground">
          <Logo className="size-6" />
          <span className="text-xl font-semibold tracking-tight">synapse</span>
        </Link>
        <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex xl:gap-3">
          <Links />
          <Link href="/docs/getting-started" className={cn(button(), "ml-3")}>Get started</Link>
        </nav>
        <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="landing-menu" onClick={() => setOpen((value) => !value)} className="ml-auto flex size-11 items-center justify-center rounded-md text-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground lg:hidden">
          {open ? <X className="size-5" strokeWidth={1.75} /> : <MenuIcon className="size-5" strokeWidth={1.75} />}
        </button>
      </div>
      {open && (
        <nav id="landing-menu" aria-label="Main" className="page max-h-[calc(100dvh-var(--header-height))] overflow-y-auto border-t border-border py-3 lg:hidden">
          <Links onClick={() => setOpen(false)} />
          <Link href="/docs/getting-started" className={cn(button({ size: "lg" }), "mt-3 w-full")}>Get started</Link>
        </nav>
      )}
    </header>
  );
}
