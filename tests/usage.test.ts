import assert from "node:assert/strict";
import { test } from "node:test";

import { disk, percent, points, size, totals } from "@/features/nodes/usage";
import type { Node, Usage } from "@/lib/api";

const usage: Usage = { cpu_percent: 50, memory_used_mb: 4096, memory_total_mb: 8192, disk_free_mb: 1024, disk_total_mb: 2048, slots: 2 };

const node = (cpus: number, current?: Usage) => ({ cpus, usage: current }) as Node;

test("totals weigh the CPU by cores and skip nodes without data", () => {
  const result = totals([node(2, usage), node(6, { ...usage, cpu_percent: 10 }), node(64)]);

  assert.deepEqual(result, { reporting: 2, cores: 8, cpu: 20, memoryUsed: 8192, memoryTotal: 16384 });
});

test("totals of nodes without data are empty", () => {
  assert.equal(totals([node(4)]).reporting, 0);
});

test("a phone counts for the memory and not for the CPU", () => {
  const phone = { ...usage, cpu_percent: undefined };

  assert.deepEqual(totals([node(2, usage), node(8, phone)]), { reporting: 2, cores: 2, cpu: 50, memoryUsed: 8192, memoryTotal: 16384 });
  assert.equal(totals([node(8, phone)]).cores, 0);
});

test("a history leaves out the samples without a value", () => {
  const history = [{ memory_used_mb: 0 }, { cpu_percent: 100, memory_used_mb: 0 }];

  assert.equal(points(history, (sample) => sample.cpu_percent, 59, 32), "59.0,1.0");
});

test("values are bounded and formatted", () => {
  assert.equal(percent(3, 0), 0);
  assert.equal(percent(30, 20), 100);
  assert.equal(size(1536), "1.5");
  assert.equal(disk(usage), "1.0 of 2.0 GB free");
  assert.equal(disk({ ...usage, disk_free_mb: null }), null);
});

test("the newest sample of the history is at the right edge", () => {
  const history = [
    { cpu_percent: 0, memory_used_mb: 0 },
    { cpu_percent: 100, memory_used_mb: 0 },
  ];

  assert.equal(points(history, (sample) => sample.cpu_percent, 59, 32), "58.0,31.0 59.0,1.0");
});
