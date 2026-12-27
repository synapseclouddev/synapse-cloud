import type { MetadataRoute } from "next";
import { pagesOf, SITE } from "@/lib/docs";
import { loadIndex } from "@/lib/docs-server";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/` },
    { url: `${SITE}/docs/` },
    { url: `${SITE}/privacy/` },
    { url: `${SITE}/terms/` },
    ...pagesOf(loadIndex()).map((p) => ({ url: `${SITE}/docs/${p.slug}/` })),
  ];
}
