import type { Node, Sample, Usage } from "@/lib/api";

export const percent = (used: number, total: number) => (total > 0 ? Math.min(100, Math.max(0, Math.round((used / total) * 100))) : 0);

export const size = (megabytes: number) => {
  const gigabytes = megabytes / 1024;

  return gigabytes < 100 ? gigabytes.toFixed(1) : String(Math.round(gigabytes));
};

export interface Totals {
  reporting: number;
  cores: number;
  cpu: number;
  memoryUsed: number;
  memoryTotal: number;
}

export function totals(nodes: Node[]): Totals {
  const sum = { reporting: 0, cores: 0, cpu: 0, memoryUsed: 0, memoryTotal: 0 };

  for (const { cpus, usage } of nodes) {
    if (!usage) {
      continue;
    }

    if (usage.cpu_percent !== undefined) {
      sum.cores += cpus;
      sum.cpu += usage.cpu_percent * cpus;
    }

    sum.reporting += 1;
    sum.memoryUsed += usage.memory_used_mb;
    sum.memoryTotal += usage.memory_total_mb;
  }

  return { ...sum, cpu: sum.cores ? Math.round(sum.cpu / sum.cores) : 0 };
}

export function points(history: Sample[], value: (sample: Sample) => number | undefined, width: number, height: number, length = 60) {
  const step = width / (length - 1);
  const first = length - history.length;

  return history
    .flatMap((sample, index) => {
      const known = value(sample);

      if (known === undefined) {
        return [];
      }

      const level = Math.min(100, Math.max(0, known));

      return `${((first + index) * step).toFixed(1)},${(height - 1 - (level / 100) * (height - 2)).toFixed(1)}`;
    })
    .join(" ");
}

export const disk = (usage: Usage) =>
  usage.disk_free_mb === null || usage.disk_total_mb === null ? null : `${size(usage.disk_free_mb)} of ${size(usage.disk_total_mb)} GB free`;
