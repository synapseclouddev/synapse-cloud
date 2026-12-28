"use client";

import { ArrowUpRight, Download } from "lucide-react";
import { useEffect, useState } from "react";
import { button } from "@/components/marketing/button";
import { cn } from "@/lib/utils";
import { fetchRelease, type Release, RELEASES, SYSTEMS } from "@/lib/release";
import { SystemIcon } from "./system-icon";

const CACHE_KEY = "synapse:downloads";

function cachedRelease(): Release | null {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as Release | null;

    return cached && Array.isArray(cached.files) ? cached : null;
  } catch {
    return null;
  }
}

function remember(release: Release) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(release));
  } catch {
    return;
  }
}

export function Downloads({ initial }: { initial: Release }) {
  const [release, setRelease] = useState(initial);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      const cached = cachedRelease();

      if (cached && cached.publishedAt > initial.publishedAt) setRelease(cached);

      try {
        const latest = await fetchRelease({ signal: controller.signal, headers: { Accept: "application/vnd.github+json" } });

        remember(latest);
        setRelease(latest);
      } catch {
        return;
      }
    }

    load();

    return () => controller.abort();
  }, [initial]);

  const platforms = SYSTEMS.map((system) => ({ system, files: release.files.filter((file) => file.system === system) })).filter((platform) => platform.files.length > 0);

  return (
    <div>
      <p className="min-h-6 font-mono text-sm text-secondary">
        Latest release {release.version && <span className="text-accent">{release.version}</span>}
      </p>
      {platforms.length > 0 ? (
        <ul className="mt-4 grid gap-px overflow-hidden rounded-[10px] border border-border bg-border md:grid-cols-2">
          {platforms.map((platform) => (
            <li key={platform.system} className="bg-background p-6 md:last:odd:col-span-2 lg:p-8">
              <h3 className="feature-title flex items-center gap-3">
                <SystemIcon system={platform.system} /> {platform.system}
              </h3>
              <div className="mt-5 flex flex-col gap-2">
                {platform.files.map((file) => (
                  <a key={file.name} href={file.url} className={cn(button({ variant: "outline" }), "h-auto min-h-11 justify-between gap-4 py-2 leading-5 whitespace-normal hover:[&_svg]:text-foreground")}>
                    <span className="min-w-0 break-words">
                      {file.label}{file.version !== release.version && ` (${file.version})`}<span className="sr-only"> for {platform.system}</span>
                    </span>
                    <Download aria-hidden className="size-4 shrink-0 text-secondary transition-colors" />
                  </a>
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <a href={RELEASES} className={cn(button({ variant: "outline", size: "xl" }), "mt-6")}>
          <Download aria-hidden className="size-4" /> Download from GitHub releases
        </a>
      )}
      {platforms.length > 0 && !platforms.some((platform) => platform.system === "macOS") && <p className="mt-5 text-secondary">There are no files for macOS. Install there from source, as in the quick start.</p>}
      <a href={RELEASES} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-1 rounded-md text-secondary transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground">
        All releases on GitHub <ArrowUpRight aria-hidden className="size-4" strokeWidth={1.75} />
      </a>
    </div>
  );
}
