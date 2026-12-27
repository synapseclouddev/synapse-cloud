import { Badge } from "@/components/ui/badge";

const TONES = {
  online: "success",
  done: "success",
  busy: "info",
  running: "info",
  paused: "warning",
  unknown: "warning",
  skipped: "warning",
  lost: "danger",
  failed: "danger",
} as const;

export function StatusBadge({ value }: { value: string }) {
  return <Badge tone={TONES[value as keyof typeof TONES] ?? "neutral"}>{value}</Badge>;
}
