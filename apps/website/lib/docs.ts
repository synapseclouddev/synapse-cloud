export const REPO = "https://github.com/synapseclouddev/synapse";
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://synapseclouddev.github.io/synapse-cloud";

export type DocPage = { slug: string; title: string; description?: string };
export type DocGroup = { title: string; pages: DocPage[] };
export type DocIndex = { title: string; source: string; groups: DocGroup[] };

export function pagesOf(index: DocIndex): DocPage[] {
  return index.groups.flatMap((g) => g.pages);
}

export function homePage(index: DocIndex): DocPage | null {
  return pagesOf(index)[0] ?? null;
}

export function findPage(index: DocIndex, slug: string): { group: DocGroup; page: DocPage } | null {
  for (const group of index.groups) {
    const page = group.pages.find((p) => p.slug === slug);
    if (page) return { group, page };
  }

  return null;
}

export type Target = { kind: "doc"; slug: string; hash: string } | { kind: "repo"; href: string } | { kind: "external"; href: string } | { kind: "anchor"; href: string };

export function resolveLink(href: string): Target {
  if (href.startsWith("#")) return { kind: "anchor", href };

  if (/^[a-z]+:/i.test(href)) return { kind: "external", href };

  const [path, hash = ""] = href.split("#");
  const doc = path.match(/^(?:\.\/)?([a-z0-9_-]+)\.md$/i);

  if (doc) return { kind: "doc", slug: doc[1], hash: hash ? `#${hash}` : "" };

  const repo = path.replace(/^\.\.\//, "");

  return { kind: "repo", href: `${REPO}/blob/master/${path.startsWith("../") ? repo : `docs/${repo}`}${hash ? `#${hash}` : ""}` };
}

export function resolveAsset(src: string): string {
  if (/^[a-z]+:/i.test(src)) return src;

  return `${REPO}/raw/master/docs/${src.replace(/^\.\//, "")}`;
}
