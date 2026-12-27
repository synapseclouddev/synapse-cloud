import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { SITE } from "@/lib/docs";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata = {
  metadataBase: new URL(SITE),
  title: "Synapse: private compute cluster on machines you already own",
  description: "Open source distributed processing on your own idle machines. Shell, Docker and WebAssembly tasks, workflows and a web dashboard, on your own server.",
  keywords: ["distributed computing", "compute cluster", "self-hosted", "open source", "job scheduler", "workflows", "WebAssembly", "Docker", "idle computers"],
  openGraph: {
    type: "website",
    siteName: "Synapse",
    url: `${SITE}/`,
    images: [`${SITE}/og.png`],
    title: "Synapse: private compute cluster on machines you already own",
    description: "Open source distributed processing on your own idle machines. Your server, your tokens.",
  },
  twitter: { card: "summary_large_image", images: [`${SITE}/og.png`] },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
