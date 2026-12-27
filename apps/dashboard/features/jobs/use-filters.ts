import { useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

export const RANGES = [
  { id: "1h", label: "Last hour", hours: 1 },
  { id: "24h", label: "Last 24 hours", hours: 24 },
  { id: "7d", label: "Last 7 days", hours: 24 * 7 },
  { id: "30d", label: "Last 30 days", hours: 24 * 30 },
  { id: "90d", label: "Last 90 days", hours: 24 * 90 },
  { id: "custom", label: "Custom range", hours: 0 },
  { id: "all", label: "All time", hours: 0 },
];

export const SIZES = [25, 50, 100];

const KEYS = ["status", "q", "range", "from", "to", "node", "workflow", "min", "max", "order", "size", "job", "task"] as const;

export type Key = (typeof KEYS)[number];
export type Filters = Record<Key, string>;

export function useFilters() {
  const params = useSearchParams();
  const filters = useMemo(() => Object.fromEntries(KEYS.map((key) => [key, params.get(key) ?? ""])) as Filters, [params]);

  const update = useCallback((changes: Partial<Filters>, mode: "push" | "replace" = "push") => {
    const next = new URLSearchParams(location.search);

    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));

    const query = next.toString();
    const url = query ? `${location.pathname}?${query}` : location.pathname;

    window.history[mode === "push" ? "pushState" : "replaceState"](null, "", url);
  }, []);

  return { filters, update };
}

const seconds = (value: string) => (value && Number(value) >= 0 ? String(Number(value) * 1000) : "");

function period({ range, from, to }: Filters) {
  if (range === "all") {
    return { from: "", to: "" };
  }

  if (range === "custom") {
    return {
      from: from ? String(new Date(`${from}T00:00:00`).getTime()) : "",
      to: to ? String(new Date(`${to}T23:59:59.999`).getTime()) : "",
    };
  }

  const hours = (RANGES.find((item) => item.id === range) ?? RANGES[3]).hours;
  const minute = Math.floor(Date.now() / 60000) * 60000;

  return { from: String(minute - hours * 3600000), to: "" };
}

export function query(filters: Filters) {
  const values = {
    status: filters.status,
    search: filters.q,
    node: filters.node,
    workflow: filters.workflow,
    order: filters.order,
    min_ms: seconds(filters.min),
    max_ms: seconds(filters.max),
    ...period(filters),
  };

  return new URLSearchParams(Object.entries(values).filter(([, value]) => value));
}
