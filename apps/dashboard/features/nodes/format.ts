const SYSTEMS: Record<string, string> = { macos: "macOS", windows: "Windows", linux: "Linux", android: "Android" };

export const system = (os: string) => SYSTEMS[os] ?? os;

export const gigabytes = (megabytes: number) => Math.round(megabytes / 1024);

export function ago(seconds: number) {
  if (seconds < 60) {
    return `${seconds}s ago`;
  }

  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m ago`;
  }

  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h ago`;
  }

  return `${Math.floor(seconds / 86400)}d ago`;
}
