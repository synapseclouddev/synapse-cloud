import type { Metadata } from "next";
import { DocsShell } from "@/features/docs";
import { homePage } from "@/lib/docs";
import { loadDoc, loadIndex } from "@/lib/docs-server";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  const home = homePage(loadIndex());

  return pageMetadata("Docs · Synapse", home?.description, "/docs/");
}

export default function DocsHome() {
  const index = loadIndex();
  const slug = homePage(index)?.slug ?? "README";

  return <DocsShell index={index} slug={slug} source={loadDoc(slug)} />;
}
