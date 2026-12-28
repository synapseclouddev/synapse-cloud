import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { REPO } from "@/lib/docs";

const link = "inline-flex min-h-11 items-center gap-1 rounded-md transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground";

export function SiteFooter() {
  return (
    <footer className="page">
      <div className="flex flex-col gap-4 border-t border-border py-8 text-[15px] text-secondary md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Logo className="size-5 text-foreground" />
          <span className="text-lg font-semibold text-foreground">synapse</span>
          <span aria-hidden>·</span>
          <span>Early stage</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-1">
          <Link href="/docs" className={link}>Docs</Link>
          <Link href="/docs/roadmap" className={link}>Roadmap</Link>
          <Link href="/privacy" className={link}>Privacy Policy</Link>
          <Link href="/terms" className={link}>Terms of Use</Link>
          <a href={REPO} target="_blank" rel="noopener noreferrer" className={link}>GitHub <ArrowUpRight aria-hidden className="size-4" strokeWidth={1.75} /></a>
        </nav>
      </div>
    </footer>
  );
}
