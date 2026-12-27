"use client";

import { ArrowDown, ArrowDownToLine, Copy, FileCode, FolderOpen, Laptop, Maximize2, Pause, Play, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { type Status as StageStatus, StatusIcon } from "@/components/ui/status-icon";
import { Pagination } from "@/features/jobs/pagination";
import { Progress } from "@/features/jobs/progress";
import { Status } from "@/features/jobs/status";
import { Tabs } from "@/features/jobs/tabs";
import { TasksTable } from "@/features/jobs/tasks";
import { Toolbar } from "@/features/jobs/toolbar";
import type { Filters } from "@/features/jobs/use-filters";
import { LimitsFields } from "@/features/nodes/limits-fields";
import { ClusterOverview } from "@/features/nodes/overview";
import { NodesTable } from "@/features/nodes/table";
import { ToolList } from "@/features/nodes/tool-list";
import { Section, TextField } from "@/features/run/fields";
import { RunModeTabs } from "@/features/run/tabs";
import { WorkflowNotes } from "@/features/workflows/notes";
import { WorkflowPipeline } from "@/features/workflows/pipeline";
import { cn } from "@/lib/utils";
import { JOB, JOBS, LOG, NODES, PIPELINE, TASKS } from "./data";
import type { SamplePipeline } from "./pipeline";
import { AppFrame, DialogMock, Editor, Heading, Select } from "./ui";

const ignore = () => {};

const LIMITED = NODES[2];
const EQUIPPED = NODES[0];

const NO_FILTERS: Filters = { status: "", q: "", range: "", from: "", to: "", node: "", workflow: "", min: "", max: "", order: "", size: "", job: "", task: "" };

export function NodesMock() {
  return (
    <AppFrame active="Nodes">
      <Heading title="Nodes" description="Computers connected to this cluster.">
        <Button>
          <Plus /> Add a machine
        </Button>
      </Heading>

      <ClusterOverview nodes={NODES} />
      <NodesTable nodes={NODES} onRevoke={ignore} onDrain={ignore} onLimit={ignore} onTools={ignore} />
    </AppFrame>
  );
}

export function LimitsMock() {
  return (
    <DialogMock behind={<NodesMock />} title={`Limits of ${LIMITED.name}`} description="What the tasks of this cluster may use on this machine. Leave a field empty for no limit." confirm="Save">
      <LimitsFields node={LIMITED} form={{ cores: "2", gigabytes: "4", timed: true, from: "22:00", to: "06:00" }} onChange={ignore} />
    </DialogMock>
  );
}

export function ToolsMock() {
  return (
    <DialogMock behind={<NodesMock />} title={`Tools of ${EQUIPPED.name}`} description="Jobs that require a tool go only to the machines that have it." className="max-w-xl">
      <ToolList tools={EQUIPPED.tools} />

      <div className="flex flex-wrap items-center gap-2">
        <Select className="font-mono">go</Select>
        <span className="flex h-control items-center rounded-control border border-border px-3 text-sm">Install</span>
      </div>
    </DialogMock>
  );
}

const STATUS_TABS = [
  { id: "", label: "All jobs" },
  { id: "running", label: "Running" },
  { id: "queued", label: "Queued" },
  { id: "failed", label: "Failed" },
  { id: "done", label: "Done" },
];

const DETAIL_TABS = [
  { id: "tasks", label: `Tasks (${JOB.total})` },
  { id: "logs", label: "Logs" },
];

const head = "h-10 px-3 text-left text-[13px] font-medium text-secondary shadow-[inset_0_-1px_0_var(--border)] first:pl-5";
const cell = "h-11 truncate px-3 whitespace-nowrap first:pl-5";

function JobsList() {
  return (
    <div className="hidden min-w-0 flex-1 flex-col lg:flex">
      <div className="px-5 pt-4">
        <div className="mb-2 flex items-center gap-3">
          <p className="text-[26px] leading-8 font-semibold">Jobs</p>
          <span className="rounded-full bg-surface-hover px-2.5 py-0.5 text-sm text-secondary tabular-nums">{JOBS.length}</span>
        </div>

        <Tabs label="Job status" value="" options={STATUS_TABS} onChange={ignore} />
        <Toolbar filters={NO_FILTERS} nodes={[]} update={ignore} />
      </div>

      <div className="flex-1 border-t border-border">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr>
              <th className={head}>Job</th>
              <th className={cn(head, "w-[118px]")}>Status</th>
              <th className={cn(head, "w-[84px]")}>Tasks</th>
              <th className={cn(head, "hidden w-[104px] 2xl:table-cell")}>Duration</th>
              <th className={cn(head, "hidden w-[132px] 2xl:table-cell")}>
                <span className="flex items-center gap-1.5 text-foreground">
                  Started <ArrowDown className="size-3.5" />
                </span>
              </th>
            </tr>
          </thead>

          <tbody>
            {JOBS.map((job) => (
              <tr key={job.id} className={cn("border-b border-border-subtle", job.id === JOB.id && "bg-status-run/10 shadow-[inset_3px_0_0_var(--status-run)]")}>
                <td className={cn(cell, "font-mono font-medium")}>{job.id}</td>
                <td className={cell}>
                  <Status value={job.status} />
                </td>
                <td className={cn(cell, "tabular-nums")}>{job.tasks}</td>
                <td className={cn(cell, "hidden tabular-nums 2xl:table-cell")}>{job.time}</td>
                <td className={cn(cell, "hidden tabular-nums 2xl:table-cell")}>{job.started}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={1} size={50} shown={JOBS.length} total={JOBS.length} next={false} onFirst={ignore} onPrevious={ignore} onNext={ignore} onSize={ignore} />
    </div>
  );
}

function JobDetails() {
  return (
    <div className="flex w-full min-w-0 flex-col bg-surface lg:w-[39%] lg:min-w-[430px] lg:shrink-0 lg:border-l lg:border-border">
      <div className="space-y-3 px-5 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium tracking-wider text-secondary uppercase">Job details</span>
          <X className="size-4 text-secondary" />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="min-w-0 font-mono text-xl font-semibold break-all">{JOB.id}</span>
          <Copy className="size-3.5 text-secondary" strokeWidth={1.75} />
          <Status value={JOB.status} className="rounded-md border border-status-run/40 bg-status-run/10 px-2 py-0.5 text-[13px]" />
        </div>

        <Progress job={JOB} />
      </div>

      <div className="flex flex-1 flex-col gap-3 px-5 pb-5">
        <Tabs label="Job" value="tasks" options={DETAIL_TABS} onChange={ignore} />
        <TasksTable tasks={TASKS} selected={22} status="" page={1} next={false} onSelect={ignore} onStatus={ignore} onPrevious={ignore} onNext={ignore} />

        <div className="flex flex-col overflow-hidden rounded-lg border border-border bg-input">
          <div className="flex h-10 items-center justify-between gap-2 border-b border-border pr-3 pl-4">
            <p className="min-w-0 truncate text-[13px] font-medium">
              Task #22 · Log <span className="ml-2 font-normal text-secondary">1 attempt</span>
            </p>

            <span className="flex shrink-0 items-center gap-4 text-secondary [&_svg]:size-4">
              <Pause />
              <ArrowDownToLine />
              <Copy className="!size-3.5" strokeWidth={1.75} />
              <Maximize2 />
            </span>
          </div>

          <pre className="overflow-hidden px-4 py-3 font-mono text-xs leading-5 text-secondary">{LOG}</pre>
        </div>
      </div>
    </div>
  );
}

export function JobsMock() {
  return (
    <AppFrame active="Jobs" flush>
      <div className="flex min-h-[640px]">
        <JobsList />
        <JobDetails />
      </div>
    </AppFrame>
  );
}

export function RunMock() {
  return (
    <AppFrame active="Run">
      <Heading title="Run" description="Send a command or a WASM module to the cluster." />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
        <Panel>
          <RunModeTabs value="command" onChange={ignore} />

          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 p-card">
            <Editor text={"git clone --depth 1 https://github.com/you/web .\nnpm ci\nnpx jest --shard=$SYNAPSE_SHARD/$SYNAPSE_SHARDS"} className="h-[216px] rounded-control border border-border" />

            <Section title="Execution" className="sm:grid-cols-2">
              <TextField label="Labels (runs-on)" placeholder="windows, gpu" value="docker" onChange={ignore} />
              <TextField label="Docker image" placeholder="alpine:3" value="node:24" onChange={ignore} />
              <TextField label="Avoid" placeholder="on-battery, node:laptop" value="on-battery" onChange={ignore} />
              <TextField label="Tolerates" placeholder="gpu" value="" onChange={ignore} />
            </Section>

            <Section title="Resources" className="sm:grid-cols-2 lg:grid-cols-5">
              <TextField label="Shards" numeric value="4" onChange={ignore} />
              <TextField label="Reserved memory" numeric unit="MB" value="2048" onChange={ignore} />
              <TextField label="Reserved CPUs" numeric value="2" onChange={ignore} />
              <TextField label="Timeout" numeric unit="s" value="3600" onChange={ignore} />
              <TextField label="Retries" numeric value="0" onChange={ignore} />
            </Section>
          </div>

          <div className="flex justify-end border-t border-border-subtle p-card">
            <Button className="w-full px-6 sm:w-auto">
              <Play /> Run
            </Button>
          </div>
        </Panel>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
          <Panel>
            <PanelHeader title="Available nodes" aside={<span className="text-sm text-secondary tabular-nums">{NODES.length}</span>} />

            <ul className="divide-y divide-border-subtle">
              {NODES.map((node) => (
                <li key={node.name} className="flex items-start gap-4 px-card py-3">
                  <Laptop className="mt-1 size-[18px] shrink-0 text-secondary" />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-semibold">{node.name}</p>

                      <span className={cn("flex shrink-0 items-center gap-1.5 text-[13px] capitalize", node.state === "busy" ? "text-status-run" : "text-status-ok")}>
                        <span className="size-2 rounded-full bg-current" />
                        {node.state}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {["shell", ...node.labels].map((label) => (
                        <span key={label} className="rounded-md border border-border px-2 py-0.5 font-mono text-xs text-secondary">
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel>
            <PanelHeader title="Recent jobs" />

            <ul className="divide-y divide-border-subtle">
              {JOBS.map((job) => (
                <li key={job.id} className="flex items-center gap-3 px-card py-3">
                  <StatusIcon status={job.status as StageStatus} />
                  <span className="min-w-0 flex-1 truncate font-mono text-[13px]">{job.id}</span>
                  <span className="shrink-0 text-[13px] text-secondary tabular-nums">{job.tasks}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </AppFrame>
  );
}

export function WorkflowsMock({ stages, notes, sources }: SamplePipeline) {
  return (
    <AppFrame active="Workflows">
      <Heading title="Workflows">
        <Select className="text-secondary">running · 14:02:11 · 2/4</Select>
        <span className="flex h-control w-64 items-center rounded-control border border-border bg-background px-3 font-mono text-sm">you/web#main</span>
        <Button>
          <Play /> Run workflow
        </Button>
      </Heading>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <Panel>
          <PanelHeader
            title={
              <>
                <FileCode className="size-4 text-secondary" /> workflow.yml
                <Badge>GitHub Actions</Badge>
              </>
            }
            aside={
              <Button variant="secondary" size="sm">
                <FolderOpen /> Open file
              </Button>
            }
          />

          <Editor text={PIPELINE} className="h-[188px]" />
        </Panel>

        <WorkflowNotes notes={notes} sources={sources} accepted onAccept={ignore} />

        <WorkflowPipeline
          title={
            <>
              <StatusIcon status="running" /> <span className="font-mono">wf-1798407370554</span>
            </>
          }
          stages={stages}
          outdated={false}
          aside={
            <>
              <Button variant="secondary" size="sm">
                Cancel run
              </Button>
              <Button variant="ghost" size="sm">
                Show the file
              </Button>
            </>
          }
        />
      </div>
    </AppFrame>
  );
}
