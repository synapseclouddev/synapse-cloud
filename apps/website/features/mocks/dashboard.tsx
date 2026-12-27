import { ArrowDown, ArrowDownToLine, Box, Calendar, CircleCheck, Cpu, FileCode, FolderOpen, Laptop, MemoryStick, Monitor, Play, Plus, Search, SlidersHorizontal, Terminal, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AppFrame, Btn, CopyIcon, Field, Status, type State } from "./ui";

const NODES = [
  { name: "desk-pc", system: "Linux · x86_64", cpu: 62, cores: 8, used: "9.4", total: "16.0", memory: 59, running: "2 of 2", completed: 41, labels: ["shell", "linux", "docker"], cpuLine: "0,25 24,22 48,9 72,14 96,11 120,13", memoryLine: "0,18 24,17 48,14 72,13 96,13 120,12" },
  { name: "old-laptop", system: "Windows · x86_64", cpu: 18, cores: 4, used: "3.1", total: "8.0", memory: 39, running: "0 of 2", completed: 17, labels: ["shell", "windows"], cpuLine: "0,28 24,27 48,20 72,26 96,27 120,26", memoryLine: "0,20 24,20 48,19 72,20 96,20 120,19" },
  { name: "mini-pc", system: "macOS · aarch64", cpu: 47, cores: 8, used: "6.0", total: "8.0", memory: 75, running: "1 of 2", completed: 33, labels: ["shell", "macos"], cpuLine: "0,27 24,19 48,21 72,12 96,18 120,17", memoryLine: "0,12 24,10 48,9 72,9 96,8 120,8" },
];

const tone = (value: number) => (value >= 90 ? "bg-status-bad" : value >= 70 ? "bg-status-warn" : "bg-status-run");

function Heading({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
      <div>
        <p className="text-[26px] font-semibold leading-8">{title}</p>
        {description && <p className="mt-1.5 text-[15px] text-secondary">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function Meter({ value, text }: { value: number; text: string }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-sm tabular-nums">{text}</p>

      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-border-subtle">
        <i className={cn("block h-full rounded-full", tone(value))} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function NodesMock() {
  const metrics = [
    { icon: Monitor, label: "Active nodes", value: "3", unit: "of 3" },
    { icon: Cpu, label: "CPU in use", value: "46%", unit: "of 20 cores" },
    { icon: MemoryStick, label: "Memory in use", value: "18.5", unit: "of 32.0 GB" },
    { icon: Play, label: "Running", value: "3" },
    { icon: CircleCheck, label: "Completed", value: "91" },
  ];

  return (
    <AppFrame active="Nodes">
      <Heading title="Nodes" description="Computers connected to this cluster.">
        <Btn className="self-start">
          <Plus /> Add a machine
        </Btn>
      </Heading>

      <div className="mb-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border @xl:grid-cols-3 @5xl:grid-cols-5">
        {metrics.map(({ icon: Icon, label, value, unit }, index) => (
          <div key={label} className={cn("flex min-w-0 flex-col gap-2 bg-surface px-4 py-4", index === 4 && "col-span-2 @5xl:col-span-1")}>
            <p className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-secondary uppercase">
              <Icon className="size-4 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{label}</span>
            </p>

            <p className="text-[26px] leading-8 font-semibold tabular-nums">
              {value}
              {unit && <span className="ml-1.5 text-sm font-medium text-secondary">{unit}</span>}
            </p>
          </div>
        ))}
      </div>

      <ul className="grid gap-3 @3xl:grid-cols-3">
        {NODES.map((node) => (
          <li key={node.name} className="space-y-3 rounded-lg border border-border bg-surface p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border text-secondary">
                  <Laptop className="size-[18px]" strokeWidth={1.75} />
                </span>

                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{node.name}</span>
                  <span className="block truncate text-[13px] text-secondary">{node.system}</span>
                </span>
              </div>

              <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-[13px] font-medium", node.running.startsWith("2") ? "border-status-run/30 bg-status-run/10 text-status-run" : "border-status-ok/30 bg-status-ok/10 text-status-ok")}>
                <span className="size-1.5 rounded-full bg-current" />
                {node.running.startsWith("2") ? "Busy" : "Online"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Meter value={node.cpu} text={`${node.cpu}% of ${node.cores} cores`} />
              <Meter value={node.memory} text={`${node.used} of ${node.total} GB`} />
            </div>

            <svg viewBox="0 0 120 32" preserveAspectRatio="none" className="h-8 w-full">
              <polyline fill="none" strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="stroke-muted-foreground" points={node.memoryLine} />
              <polyline fill="none" strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="stroke-status-run" points={node.cpuLine} />
            </svg>

            <div className="grid grid-cols-3 gap-2">
              {[["Running", node.running], ["Completed", node.completed], ["Last seen", "3s ago"]].map(([label, value]) => (
                <div key={label}>
                  <p className="text-[11px] tracking-wide text-secondary uppercase">{label}</p>
                  <p className="text-sm tabular-nums">{value}</p>
                </div>
              ))}
            </div>

            <div className="flex items-end justify-between gap-2 border-t border-border pt-3">
              <div className="flex min-w-0 flex-wrap gap-1.5">
                {node.labels.map((label) => <span key={label} className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-xs text-secondary">{label}</span>)}
              </div>

              <span className="rounded-control border border-border px-3 py-1 text-sm">Revoke</span>
            </div>
          </li>
        ))}
      </ul>
    </AppFrame>
  );
}

const JOBS: { id: string; status: State; tasks: string; time: string; started: string }[] = [
  { id: "job-1798346547", status: "running", tasks: "5/8", time: "12s", started: "14:02:11" },
  { id: "run-1798346541502", status: "done", tasks: "1/1", time: "840ms", started: "14:01:02" },
  { id: "wf-1798346542021-report", status: "done", tasks: "1/1", time: "1s", started: "13:58:40" },
  { id: "wf-1798346542021-test", status: "done", tasks: "4/4", time: "2m 4s", started: "13:56:36" },
  { id: "run-1798345900000", status: "failed", tasks: "0/1", time: "3s", started: "13:51:05" },
];

export function JobsMock() {
  return (
    <AppFrame active="Jobs">
      <div className="mb-2 flex items-center gap-3">
        <p className="text-[26px] leading-8 font-semibold">Jobs</p>
        <span className="rounded-full bg-surface-hover px-2.5 py-0.5 text-sm text-secondary">5</span>
      </div>

      <div className="flex overflow-hidden border-b border-border">
        {["All jobs", "Running", "Queued", "Failed", "Done"].map((tab, index) => (
          <span key={tab} className={cn("-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium", index === 0 ? "border-foreground" : "border-transparent text-secondary")}>{tab}</span>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 py-3">
        <span className="flex h-control min-w-[180px] flex-1 items-center gap-2 rounded-control border border-border bg-input px-3 text-sm text-muted-foreground">
          <Search className="size-4" /> Search by job ID or name
        </span>

        <span className="flex h-control items-center gap-2 rounded-control border border-border bg-input px-3 text-sm">
          <Calendar className="size-4 text-secondary" /> Last 30 days
        </span>

        <Btn variant="outline">
          <SlidersHorizontal /> Filters
        </Btn>
      </div>

      <div className="grid grid-cols-1 gap-4 @4xl:grid-cols-[minmax(0,1fr)_380px]">
        <table className="w-full table-fixed self-start border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border text-left text-secondary">
              <th className="h-10 font-medium">Job</th>
              <th className="w-[104px] font-medium">Status</th>
              <th className="w-[52px] font-medium">Tasks</th>
              <th className="hidden w-[84px] font-medium @2xl:table-cell">Duration</th>
              <th className="hidden w-[84px] font-medium @2xl:table-cell">
                <span className="flex items-center gap-1 text-foreground">Started <ArrowDown className="size-3.5" /></span>
              </th>
            </tr>
          </thead>

          <tbody>
            {JOBS.map((job, index) => (
              <tr key={job.id} className={cn("border-b border-border-subtle", index === 0 && "bg-status-run/10")}>
                <td className="h-11 truncate pr-2 font-mono font-medium">{job.id}</td>
                <td><Status value={job.status} /></td>
                <td className="tabular-nums">{job.tasks}</td>
                <td className="hidden tabular-nums @2xl:table-cell">{job.time}</td>
                <td className="hidden tabular-nums @2xl:table-cell">{job.started}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="min-w-0 space-y-3 rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wider text-secondary uppercase">Job details</span>
            <X className="size-4 text-secondary" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-lg font-semibold">job-1798346547</span>
            <CopyIcon />
            <Status value="running" className="rounded-md border border-status-run/40 bg-status-run/10 px-2 py-0.5 text-[13px]" />
          </div>

          <p className="text-sm text-secondary">5 of 8 tasks completed</p>

          <div className="flex h-3.5 gap-1.5">
            {Array.from({ length: 8 }, (_, index) => <i key={index} className={cn("flex-1 rounded-sm", index < 5 ? "bg-status-ok" : index < 7 ? "bg-status-run" : "bg-border-hover")} />)}
          </div>

          <div className="flex border-b border-border text-sm font-medium">
            <span className="-mb-px border-b-2 border-foreground px-3 py-2">Tasks (8)</span>
            <span className="px-3 py-2 text-secondary">Logs</span>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-input">
            <div className="flex items-center justify-between border-b border-border px-3 py-2 text-[13px] font-medium">
              <span>Task #6 · Log <span className="ml-2 font-normal text-secondary">1 attempt</span></span>
              <span className="flex gap-3 text-secondary">
                <ArrowDownToLine className="size-4" />
                <CopyIcon />
              </span>
            </div>

            <pre className="overflow-hidden px-3 py-3 font-mono text-xs leading-5 text-secondary">{"(waiting for output)"}</pre>
          </div>
        </div>
      </div>
    </AppFrame>
  );
}

export function RunMock() {
  const section = "mb-2 text-[15px] font-semibold";

  return (
    <AppFrame active="Run">
      <Heading title="Run" description="Send a command or a WASM module to the cluster." />

      <div className="grid grid-cols-1 items-start gap-4 @4xl:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <div className="flex gap-2 border-b border-border-subtle px-3">
            <span className="-mb-px flex h-14 items-center gap-2.5 border-b-2 border-foreground px-3 text-sm font-semibold"><Terminal className="size-[18px]" /> Command</span>
            <span className="flex h-14 items-center gap-2.5 px-3 text-sm font-semibold text-secondary"><Box className="size-[18px]" /> WASM module</span>
          </div>

          <div className="space-y-5 p-4">
            <pre className="h-28 overflow-hidden rounded-control border border-border bg-input p-3 font-mono text-[13px]">echo shard $SYNAPSE_SHARD of $SYNAPSE_SHARDS</pre>

            <div>
              <p className={section}>Execution</p>
              <div className="grid gap-3 @xl:grid-cols-2">
                <Field label="Labels (runs-on)" placeholder="windows, gpu" mono />
                <Field label="Docker image" placeholder="alpine:3" mono />
                <Field label="Avoid" placeholder="on-battery, node:laptop" mono />
                <Field label="Tolerates" placeholder="gpu" mono />
              </div>
            </div>

            <div>
              <p className={section}>Resources</p>
              <div className="grid grid-cols-2 gap-3 @xl:grid-cols-5">
                <Field label="Shards" value="4" mono />
                <Field label="Reserved memory" value="0" unit="MB" mono />
                <Field label="Reserved CPUs" value="0" mono />
                <Field label="Timeout" value="3600" unit="s" mono />
                <Field label="Retries" value="0" mono />
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-border-subtle p-4">
            <Btn className="px-6"><Play /> Run</Btn>
          </div>
        </div>

        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <div className="flex min-h-14 items-center justify-between border-b border-border-subtle px-4">
            <span className="text-[15px] font-semibold">Available nodes</span>
            <span className="text-sm text-secondary">{NODES.length}</span>
          </div>

          <ul className="divide-y divide-border-subtle">
            {NODES.map((node) => (
              <li key={node.name} className="flex items-start gap-4 px-4 py-3">
                <Laptop className="mt-1 size-[18px] shrink-0 text-secondary" />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{node.name}</p>

                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {node.labels.map((label) => <span key={label} className="rounded-md border border-border px-2 py-0.5 font-mono text-xs text-secondary">{label}</span>)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </AppFrame>
  );
}

function Stage({ name, state, details, text }: { name: string; state: State; details: string; text: string }) {
  return (
    <div className={cn("flex min-h-28 min-w-0 flex-col justify-between gap-2 rounded-lg border bg-input p-4", state === "running" ? "border-status-run/60" : "border-border")}>
      <div className="flex items-center justify-between gap-3">
        <span className="truncate font-mono text-sm font-semibold">{name}</span>
        <Status value={state} className="rounded-full bg-surface-selected px-2.5 py-0.5 text-xs" />
      </div>

      <p className="truncate font-mono text-xs text-muted-foreground">{details}</p>
      <p className="truncate font-mono text-[13px] text-secondary">{text}</p>
    </div>
  );
}

export function WorkflowsMock() {
  return (
    <AppFrame active="Workflows">
      <Heading title="Workflows">
        <Btn className="self-start"><Play /> Run workflow</Btn>
      </Heading>

      <div className="grid grid-cols-1 gap-4">
        <div className="rounded-card border border-border bg-surface">
          <div className="flex min-h-14 items-center justify-between border-b border-border-subtle px-4 text-[15px] font-semibold">
            Stages <span className="text-sm font-normal text-secondary">2</span>
          </div>

          <div className="grid items-center gap-3 p-4 @2xl:grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)]">
            <Stage name="build" state="done" details="Start" text="$ echo build" />

            <svg viewBox="0 0 40 8" className="hidden h-2 w-10 @2xl:block">
              <path d="M0 4H34" className="stroke-status-ok/60" strokeWidth="1.5" />
              <path d="M32 0l8 4-8 4z" fill="#71717a" />
            </svg>

            <Stage name="test" state="running" details="After build · 4 shards" text="$ echo test $SYNAPSE_SHARD/$SYNAPSE_SHARDS" />
          </div>
        </div>

        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
            <div>
              <p className="flex items-center gap-2 text-[15px] font-semibold">
                <FileCode className="size-4 text-secondary" /> workflow.yml
                <span className="rounded-md border border-border px-2 py-0.5 text-[13px] font-medium text-secondary">Synapse</span>
              </p>

              <p className="mt-0.5 text-sm text-secondary">Paste a Synapse workflow, a GitHub Actions workflow or a declarative Jenkinsfile. Scripted Jenkinsfiles are not supported.</p>
            </div>

            <Btn variant="outline"><FolderOpen /> Open file</Btn>
          </div>

          <pre className="overflow-hidden bg-input p-4 font-mono text-[13px] leading-6">{`jobs:
  build:
    steps:
      - run: echo build
  test:
    needs: build
    shards: 4
    steps:
      - run: echo test $SYNAPSE_SHARD/$SYNAPSE_SHARDS`}</pre>
        </div>
      </div>
    </AppFrame>
  );
}
