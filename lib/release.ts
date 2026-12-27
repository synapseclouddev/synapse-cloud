import { REPO } from "@/lib/docs";

export const RELEASES = `${REPO}/releases`;
export const RELEASE_LIST = "https://api.github.com/repos/synapseclouddev/synapse/releases?per_page=100";
export const MOBILE_RELEASE_LIST = "https://api.github.com/repos/synapseclouddev/synapse-mobile/releases?per_page=30";
export const REVALIDATE_SECONDS = 300;

export const SYSTEMS = ["Windows", "macOS", "Linux", "Android", "Other files"] as const;

export type System = (typeof SYSTEMS)[number];
export type Download = { system: System; label: string; name: string; url: string; version: string };
export type Release = { version: string; publishedAt: string; files: Download[] };

export type ApiRelease = {
  tag_name: string;
  published_at: string;
  draft: boolean;
  prerelease: boolean;
  assets: { name: string; browser_download_url: string }[];
};

export const NO_RELEASE: Release = { version: "", publishedAt: "", files: [] };

const ANDROID_COMMANDS = "Synapse Linux, the companion for shell commands";

const NAMES: Record<string, System> = { windows: "Windows", macos: "macOS", linux: "Linux" };

function architecture(system: System, value: string) {
  if (system === "macOS") return { aarch64: "Apple silicon", x86_64: "Intel", universal: "universal" }[value] ?? value;

  return value === "aarch64" ? "ARM64" : value;
}

export function describe(name: string): { system: System; label: string } | null {
  const binary = /^synapse-(linux|windows|macos)-(\w+)\.(tar\.gz|zip)$/.exec(name);

  if (binary) {
    const system = NAMES[binary[1]];

    return { system, label: `Command line, ${architecture(system, binary[2])} ${binary[3]}` };
  }

  const desktop = /^Synapse-Desktop-(linux|windows|macos)-(x86_64|aarch64|universal)(?:-setup)?\.(.+)$/.exec(name);

  if (desktop) {
    const system = NAMES[desktop[1]];

    return { system, label: `Desktop app, ${architecture(system, desktop[2])} ${desktop[3]}` };
  }

  if (/^Synapse-Setup(-[\d.]+)?\.exe$/.test(name)) return { system: "Windows", label: "Installer" };

  if (name === "Synapse-Android-Linux.apk") return { system: "Android", label: ANDROID_COMMANDS };

  if (/^Synapse-Android.*\.apk$/.test(name)) return { system: "Android", label: "APK" };

  return null;
}

function newestFirst(releases: ApiRelease[]) {
  return releases
    .filter((release) => !release.draft && !release.prerelease)
    .sort((first, second) => second.published_at.localeCompare(first.published_at));
}

export function selectRelease(releases: ApiRelease[], mobile: ApiRelease[] = []): Release {
  const published = newestFirst(releases);

  const latest = published.find((release) => release.assets.some((asset) => describe(asset.name)));

  if (!latest) throw new Error("no release has downloads");

  const files = new Map<string, Download>();

  for (const release of newestFirst([...releases, ...mobile])) {
    const version = release.tag_name.slice(release.tag_name.lastIndexOf("/") + 1);

    for (const asset of release.assets) {
      const known = describe(asset.name);

      if (!known && release !== latest) continue;

      const file = known ?? { system: "Other files" as const, label: asset.name };
      const key = `${file.system} ${file.label}`;

      if (!files.has(key)) files.set(key, { ...file, name: asset.name, url: asset.browser_download_url, version });
    }
  }

  const last = (file: Download) => Number(file.label === ANDROID_COMMANDS);
  const ordered = [...files.values()].sort((first, second) => last(first) - last(second));

  return { version: latest.tag_name.slice(latest.tag_name.lastIndexOf("/") + 1), publishedAt: latest.published_at, files: ordered };
}

async function fetchList(url: string, init?: RequestInit): Promise<ApiRelease[]> {
  const response = await fetch(url, init);

  if (!response.ok) throw new Error(`release request answered ${response.status}`);

  return (await response.json()) as ApiRelease[];
}

export async function fetchRelease(init?: RequestInit): Promise<Release> {
  const [releases, mobile] = await Promise.all([fetchList(RELEASE_LIST, init), fetchList(MOBILE_RELEASE_LIST, init).catch(() => [])]);

  return selectRelease(releases, mobile);
}

export async function releaseAtBuild(): Promise<Release> {
  const token = process.env.GITHUB_TOKEN;

  try {
    return await fetchRelease({ next: { revalidate: REVALIDATE_SECONDS }, headers: token ? { Authorization: `Bearer ${token}` } : {} });
  } catch {
    return NO_RELEASE;
  }
}
