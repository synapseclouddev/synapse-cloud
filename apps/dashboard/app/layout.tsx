import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

const title = "Synapse web app: run work on your own machines";
const description = "Sign in to your Synapse cluster: add machines, run shell, Docker and WebAssembly tasks, run workflows and follow jobs live.";

export const metadata: Metadata = {
  metadataBase: new URL("https://app.synapsecloud.dev"),
  title,
  description,
  keywords: ["Synapse", "distributed computing", "compute cluster", "job dashboard", "workflows", "self-hosted"],
  openGraph: { type: "website", siteName: "Synapse", title, description, url: "/", images: ["https://synapseclouddev.github.io/synapse-cloud/og.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["https://synapseclouddev.github.io/synapse-cloud/og.png"] },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
