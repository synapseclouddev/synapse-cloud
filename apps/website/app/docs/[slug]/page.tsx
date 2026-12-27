import type { Metadata } from "next";
import { DocsShell } from "@/features/docs";
import { findPage, pagesOf } from "@/lib/docs";
import { loadDoc, loadIndex } from "@/lib/docs-server";

export const dynamicParams = false;

export function generateStaticParams() {
  return pagesOf(loadIndex()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const found = findPage(loadIndex(), slug);
  if (!found) return { title: "Synapse docs" };

  return {
    title: `${found.page.title} · Synapse docs`,
    description: found.page.description,
    alternates: { canonical: `/docs/${slug}/` },
  };
}

export default async function DocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  return <DocsShell index={loadIndex()} slug={slug} source={loadDoc(slug)} />;
}
