import type { MetadataRoute } from "next";

import { pagesOf, SITE } from "@/lib/docs";
import { loadIndex } from "@/lib/docs-server";
import { modified } from "@/lib/modified";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = [
    ["/", "synapse-cloud", "app/(marketing)/page.web.tsx"],
    ["/docs", "synapse", "docs/index.json"],
    ["/privacy", "synapse-cloud", "app/(marketing)/privacy/page.web.tsx"],
    ["/terms", "synapse-cloud", "app/(marketing)/terms/page.web.tsx"],
    ...pagesOf(loadIndex()).map(({ slug }) => [`/docs/${slug}`, "synapse", `docs/${slug}.md`]),
  ];

  return Promise.all(pages.map(async ([page, repository, path]) => ({ url: `${SITE}${page}`, lastModified: await modified(repository, path) })));
}
