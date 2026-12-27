import type { Metadata } from "next";
import { DocsShell } from "@/features/docs";
import { homePage } from "@/lib/docs";
import { loadDoc, loadIndex } from "@/lib/docs-server";

export function generateMetadata(): Metadata {
  const home = homePage(loadIndex());

  return {
    title: "Docs · Synapse",
    description: home?.description,
    alternates: { canonical: "/docs/" },
  };
}

export default function DocsHome() {
  const index = loadIndex();
  const slug = homePage(index)?.slug ?? "README";

  return <DocsShell index={index} slug={slug} source={loadDoc(slug)} />;
}
