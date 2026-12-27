import { REPO } from "@/lib/docs";

export const RELEASES = `${REPO}/releases`;
export const LATEST_RELEASE = "https://api.github.com/repos/synapseclouddev/synapse/releases/latest";

export type Release = { tag: string; publishedAt: string; assets: string[] };

export const KNOWN_RELEASE: Release = { tag: "", publishedAt: "", assets: ["Synapse-Setup.exe"] };

export async function fetchRelease(init?: RequestInit): Promise<Release> {
  const response = await fetch(LATEST_RELEASE, init);

  if (!response.ok) throw new Error(`release request answered ${response.status}`);

  const payload = (await response.json()) as { tag_name: string; published_at: string; assets: { name: string }[] };

  return { tag: payload.tag_name, publishedAt: payload.published_at, assets: payload.assets.map((asset) => asset.name) };
}

export async function releaseAtBuild(): Promise<Release> {
  const token = process.env.GITHUB_TOKEN;

  try {
    return await fetchRelease({ cache: "force-cache", headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    return KNOWN_RELEASE;
  }
}
