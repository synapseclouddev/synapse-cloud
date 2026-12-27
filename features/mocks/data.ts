import type { JobSummary, Node, Sample, StageState, Task } from "@/lib/api";
import type { Card } from "@/features/workflows/card";

const LOAD = [0, 3, 1, 6, 4, 9, 7, 2, 5, 12, 8, 3, 10, 6, 1];

const history = (cpu: number | undefined, memory: number, step: number): Sample[] =>
  Array.from({ length: 60 }, (_, index) => ({
    ...(cpu === undefined ? {} : { cpu_percent: cpu + LOAD[(index * step) % LOAD.length] * 2 - 10 }),
    memory_used_mb: memory + LOAD[Math.floor(index / 4) % LOAD.length] * 40,
  }));

export const NODES: Node[] = [
  {
    agent_id: "a-1",
    key: "4fc7b934bf23",
    name: "desk-pc",
    os: "linux",
    arch: "x86_64",
    cpus: 16,
    memory_mb: 32768,
    state: "busy",
    running: 2,
    completed: 41,
    last_seen_secs: 1,
    shell: true,
    labels: ["linux", "docker"],
    limits: {},
    remote_install: true,
    installable: ["cargo", "cmake", "dotnet", "gcc", "git", "go", "java", "make", "maven", "node", "php", "python", "ruby"],
    tools: [
      { name: "gcc", version: "14.2.0" },
      { name: "git", version: "2.47.3" },
      { name: "node", version: "24.4.1" },
      { name: "python", version: "3.13.5" },
    ],
    usage: { cpu_percent: 62, memory_used_mb: 13824, memory_total_mb: 32768, disk_free_mb: 421888, disk_total_mb: 953344, slots: 4 },
    history: history(62, 13400, 1),
  },
  {
    agent_id: "a-2",
    key: "c851c79e544e",
    name: "mini-pc",
    os: "macos",
    arch: "aarch64",
    cpus: 8,
    memory_mb: 16384,
    state: "busy",
    running: 1,
    completed: 33,
    last_seen_secs: 0,
    shell: true,
    labels: ["macos"],
    limits: {},
    tools: [
      { name: "git", version: "2.50.1" },
      { name: "go", version: "1.25.4" },
      { name: "node", version: "25.2.1" },
    ],
    usage: { cpu_percent: 47, memory_used_mb: 9830, memory_total_mb: 16384, disk_free_mb: 187392, disk_total_mb: 471040, slots: 2 },
    history: history(47, 9500, 2),
  },
  {
    agent_id: "a-3",
    key: "1ed8fc67732d",
    name: "old-laptop",
    os: "windows",
    arch: "x86_64",
    cpus: 4,
    memory_mb: 8192,
    state: "online",
    running: 0,
    completed: 17,
    last_seen_secs: 2,
    shell: true,
    labels: ["windows"],
    limits: { cpu_millis: 2000, memory_mb: 4096 },
    remote_install: true,
    installable: ["cargo", "cmake", "dotnet", "git", "go", "java", "node", "php", "python", "ruby"],
    tools: [
      { name: "git", version: "2.51.0" },
      { name: "python", version: "3.12.10" },
    ],
    usage: { cpu_percent: 18, memory_used_mb: 3174, memory_total_mb: 8192, disk_free_mb: 96256, disk_total_mb: 243712, slots: 2 },
    history: history(18, 3000, 4),
  },
  {
    agent_id: "a-4",
    key: "18e1efb75381",
    name: "spare-phone",
    os: "android",
    arch: "aarch64",
    cpus: 8,
    memory_mb: 512,
    state: "online",
    running: 0,
    completed: 12,
    last_seen_secs: 4,
    shell: true,
    labels: ["android", "mobile"],
    limits: {},
    usage: { memory_used_mb: 3277, memory_total_mb: 5837, disk_free_mb: 61440, disk_total_mb: 112640, slots: 1 },
    history: history(undefined, 3000, 1),
  },
];

export const JOB: JobSummary = {
  id: "wf-1798407329118-test",
  status: "running",
  total: 4,
  completed: 1,
  running: 3,
  failed: 0,
  queued: 0,
  created_ms: 0,
  started_ms: 0,
  finished_ms: null,
};

export const JOBS = [
  { id: JOB.id, status: "running", tasks: "1/4", time: "19s", started: "14:02:11" },
  { id: "wf-1798407329118-lint", status: "done", tasks: "1/1", time: "11s", started: "14:01:59" },
  { id: "job-1798407127", status: "done", tasks: "8/8", time: "4s", started: "13:58:40" },
  { id: "run-1798406996100-5b1e02d7", status: "failed", tasks: "0/1", time: "3s", started: "13:56:36" },
  { id: "run-1798406711027-8facf00c", status: "done", tasks: "1/1", time: "840ms", started: "13:51:51" },
];

const task = (task_id: number, status: string, agent: string, elapsed_ms: number): Task => ({ task_id, status, agent, elapsed_ms, attempts: 1, outcome: null, outputs: [] });

export const TASKS: Task[] = [
  task(21, "done", "desk-pc", 16400),
  task(22, "running", "desk-pc", 19000),
  task(23, "running", "mini-pc", 19000),
  task(24, "running", "desk-pc", 2600),
];

export const LOG = `> jest --shard=2/4

PASS test/cart/total.test.js
PASS test/cart/coupon.test.js
PASS test/api/orders.test.js
PASS test/api/refunds.test.js (5.8 s)
PASS test/pages/checkout.test.js
RUNS test/pages/account.test.js`;

export const PIPELINE = `name: CI
on: [push, workflow_dispatch]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm ci && npm run lint

  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node: [22, 24]
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: \${{ matrix.node }}
      - run: npm ci && npm test

  build:
    needs: [lint, test]
    runs-on: ubuntu-latest
    container: node:24
    steps:
      - uses: actions/checkout@v7
      - run: npm ci && npm run build
`;

const PROGRESS: Record<string, StageState> = { lint: "done", "test (22)": "done", "test (24)": "running" };

export const progress = (cards: Card[]) => cards.map((card) => ({ ...card, state: PROGRESS[card.title] ?? card.state }));
