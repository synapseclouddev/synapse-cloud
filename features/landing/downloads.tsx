"use client";

import { ArrowUpRight, Download } from "lucide-react";
import { useEffect, useState } from "react";
import { button } from "@/components/marketing/button";
import { fetchRelease, type Release, RELEASES } from "@/lib/release";

const CACHE_KEY = "synapse:latest-release";

const PLATFORMS = [
  { system: "Windows", files: [{ name: "Synapse-Setup.exe", label: "Installer" }, { name: "synapse-windows-x86_64.zip", label: "x86_64 zip" }, { name: "Synapse-Desktop-windows-x86_64-setup.exe", label: "Desktop app" }] },
  { system: "macOS", files: [{ name: "synapse-macos-aarch64.tar.gz", label: "Apple silicon" }, { name: "synapse-macos-x86_64.tar.gz", label: "Intel" }, { name: "Synapse-Desktop-macos-aarch64.dmg", label: "Desktop app, Apple silicon" }] },
  { system: "Linux", files: [{ name: "synapse-linux-x86_64.tar.gz", label: "x86_64" }, { name: "synapse-linux-aarch64.tar.gz", label: "ARM64" }, { name: "Synapse-Desktop-linux-x86_64.deb", label: "Desktop app, deb" }, { name: "Synapse-Desktop-linux-x86_64.AppImage", label: "Desktop app, AppImage" }] },
];

function cachedRelease(): Release | null {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as Release | null;

    return cached && Array.isArray(cached.assets) ? cached : null;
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

  const platforms = PLATFORMS.map((platform) => ({ ...platform, files: platform.files.filter((file) => release.assets.includes(file.name)) })).filter((platform) => platform.files.length > 0);

  return (
    <div>
      <p className="min-h-6 font-mono text-sm text-secondary">
        Latest release {release.tag && <span className="text-accent">{release.tag}</span>}
      </p>
      {platforms.length > 0 && (
        <ul className="mt-6 grid overflow-hidden rounded-[10px] border border-border md:grid-flow-col md:auto-cols-fr">
          {platforms.map((platform) => (
            <li key={platform.system} className="border-border p-6 max-md:[&:not(:first-child)]:border-t md:[&:not(:first-child)]:border-l lg:p-8">
              <h3 className="feature-title">{platform.system}</h3>
              <div className="mt-5 flex flex-col gap-3">
                {platform.files.map((file) => (
                  <a key={file.name} href={release.tag ? `${RELEASES}/download/${release.tag}/${file.name}` : RELEASES} className={button({ variant: "outline", size: "xl" })}>
                    <Download aria-hidden className="size-4" /> {file.label}<span className="sr-only"> for {platform.system}</span>
                  </a>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 text-secondary">New releases have no files for macOS. Install there from source, as in the quick start.</p>
      <a href={RELEASES} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-1 rounded-md text-secondary transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground">
        All releases on GitHub <ArrowUpRight aria-hidden className="size-4" strokeWidth={1.75} />
      </a>
    </div>
  );
}
