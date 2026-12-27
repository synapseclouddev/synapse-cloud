import { api, available, Failed, type NewStage, type Node } from "@/lib/api";

export interface Command {
  command: string;
  shards: number;
  runsOn: string[];
  image: string;
  memoryMb: number;
  timeoutSecs: number;
  retries?: number;
  cpus?: number;
  avoid?: string[];
  tolerates?: string[];
}

export interface Module {
  module: File;
  inputs: File[];
  batch: number;
  args: string;
  memoryMb: number;
  timeoutSecs: number;
}

const FUEL = 2 ** 62;

export const MAX_RETRIES = 10;
export const MAX_CPUS = 4096;

const millis = (cpus: number) => Math.round(cpus * 1000);

const labels = (command: Command) => [...new Set([...command.runsOn, ...(command.image ? ["docker"] : [])])];

export const list = (text: string) =>
  text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const has = (node: Node, label: string) => node.labels.includes(label) || label === `node:${node.name}`;

const allowed = (node: Node, { avoid = [], tolerates = [] }: Command) =>
  !avoid.some((label) => has(node, label)) && (node.taints ?? []).every((taint) => taint === "on-battery" || tolerates.includes(taint));

const rules = ({ avoid = [], tolerates = [] }: Command) => ({
  ...(avoid.length ? { avoid } : {}),
  ...(tolerates.length ? { tolerates } : {}),
});

function assertRunnable(nodes: Node[], command: Command, name: string) {
  const fits = nodes.some(
    (node) =>
      node.shell &&
      available(node) &&
      node.memory_mb >= command.memoryMb &&
      node.cpus >= (command.cpus ?? 0) &&
      labels(command).every((label) => has(node, label)) &&
      allowed(node, command),
  );

  if (!fits) {
    const wanted = [
      ...labels(command),
      ...(command.memoryMb ? [`${command.memoryMb} MB of memory`] : []),
      ...(command.cpus ? [`${command.cpus} CPUs`] : []),
    ];

    throw new Error(`${name}: no online agent that runs commands ${wanted.length ? `accepts ${wanted.join(", ")}` : "accepts it"}`);
  }
}

async function queue(jobId: string, command: Command) {
  for (let shard = 1; shard <= command.shards; shard++) {
    const { task_id } = await api.createTask({
      job_id: jobId,
      module_sha: "",
      args: [],
      input_names: [],
      limits: { memory_mb: command.memoryMb, fuel: 0, timeout_secs: command.timeoutSecs },
      command: command.command,
      runs_on: labels(command),
      image: command.image || null,
      ...(command.retries ? { retries: command.retries } : {}),
      ...(command.cpus ? { cpu_millis: millis(command.cpus) } : {}),
      ...rules(command),
      env: { SYNAPSE_SHARD: String(shard), SYNAPSE_SHARDS: String(command.shards) },
    });

    await api.ready(task_id);
  }
}

export async function runCommand(command: Command) {
  assertRunnable(await api.nodes(), command, "command");

  const jobId = `run-${Date.now()}`;

  await queue(jobId, command);

  return jobId;
}

export async function runModule({ module, inputs, batch, args, memoryMb, timeoutSecs }: Module) {
  const { sha } = await api.putModule(module);
  const jobId = `job-${Date.now()}`;

  for (let start = 0; start < inputs.length; start += batch) {
    const files = inputs.slice(start, start + batch);

    const { task_id } = await api.createTask({
      job_id: jobId,
      module_sha: sha,
      args: args.split(/\s+/).filter(Boolean),
      input_names: files.map((file) => file.name),
      limits: { memory_mb: memoryMb, fuel: FUEL, timeout_secs: timeoutSecs },
    });

    for (const file of files) {
      await api.putInput(task_id, file.name, file);
    }

    await api.ready(task_id);
  }

  return jobId;
}

export async function runWorkflow(stages: NewStage[]) {
  try {
    return (await api.createWorkflow({ stages })).id;
  } catch (failure) {
    if (failure instanceof Failed && (failure.status === 404 || failure.status === 405)) {
      throw new Error("This server cannot run workflows. Update it to the version of this page.");
    }

    throw failure;
  }
}
