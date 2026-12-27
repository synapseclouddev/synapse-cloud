import type { Metadata } from "next";
import { SITE } from "@/lib/docs";

const IMAGE = `${SITE}/og.png`;

export function pageMetadata(title: string, description: string | undefined, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "Synapse", locale: "en_US", url: path, title, description, images: [IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [IMAGE] },
  };
}
