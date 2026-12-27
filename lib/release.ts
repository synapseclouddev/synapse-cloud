import { REPO } from "@/lib/docs";

export const RELEASES = `${REPO}/releases`;
export const RELEASE_LIST = "https://api.github.com/repos/synapseclouddev/synapse/releases?per_page=100";

export type Release = { tag: string; publishedAt: string; assets: string[] };

export const KNOWN_RELEASE: Release = { tag: "", publishedAt: "", assets: ["Synapse-Setup.exe"] };

export async function fetchRelease(init?: RequestInit): Promise<Release> {
  const response = await fetch(RELEASE_LIST, init);

  if (!response.ok) throw new Error(`release request answered ${response.status}`);

  const releases = (await response.json()) as { tag_name: string; published_at: string; draft: boolean; prerelease: boolean; assets: { name: string }[] }[];
  const payload = releases.find((release) => !release.draft && !release.prerelease && release.assets.length > 0);

  if (!payload) throw new Error("no release has downloads");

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
