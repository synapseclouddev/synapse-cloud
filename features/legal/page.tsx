import Link from "next/link";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/marketing/site-footer";
import { LandingHeader } from "@/features/landing";
import { REPO } from "@/lib/docs";

export const UPDATED = "28 December 2026";
export const CONTACT = "support@actionplatform.io";

export function Email() {
  return <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;
}

export function Issues({ children }: { children: ReactNode }) {
  return (
    <a href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <LandingHeader />
      <main className="legal mx-auto w-full max-w-[84ch] px-5 py-12 md:py-16">
        <article className="doc">
          <h1>{title}</h1>
          <p>Last updated: {UPDATED}</p>
          {children}
          <hr />
          <p>
            See also the <Link href="/privacy">Privacy Policy</Link> and the <Link href="/terms">Terms of Use</Link>.
          </p>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
