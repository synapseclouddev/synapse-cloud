import { Geist, Geist_Mono } from "next/font/google";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE } from "@/lib/docs";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  applicationName: "Synapse",
  keywords: [
    "self-hosted distributed computing",
    "private compute cluster",
    "job scheduler",
    "task queue",
    "workflow engine",
    "WebAssembly",
    "Docker",
    "MCP server",
    "distributed tests",
    "GitHub Actions on your own machines",
    "Android",
    "homelab",
    "batch processing",
    "Rust",
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
