import { parse } from "yaml";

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

export interface Stage extends Command {
  needs: string[];
  shell?: string;
  when?: "success" | "failure" | "always" | "never";
  optional?: boolean;
  label?: string;
  summary?: string;
  groups?: string[];
  reports?: boolean;
}

const FUEL = 2 ** 62;

export const MAX_RETRIES = 10;
export const MAX_CPUS = 4096;

const millis = (cpus: number) => Math.round(cpus * 1000);

const labels = (command: Command & { shell?: string }) => [
  ...new Set([...command.runsOn, ...(command.image ? ["docker"] : []), ...(command.shell === "cmd" ? ["windows"] : [])]),
];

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

const CHUNK = 16_000;

const pack = (text: string) => text.replaceAll("\\", "\x01");

export function split(script: string) {
  if (script.length <= CHUNK) {
    return { command: script, parts: {} };
  }

  const parts: Record<string, string> = {};

  for (let start = 0; start < script.length; start += CHUNK) {
    parts[`SYNAPSE_SCRIPT_${start / CHUNK + 1}`] = pack(script.slice(start, start + CHUNK));
  }

  const names = Object.keys(parts);

  return { command: `sy_script=$(printf %s "${names.map((name) => `$${name}`).join("")}" | tr '\\001' '\\\\'); unset ${names.join(" ")}; eval "$sy_script"`, parts };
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

const many = (value: unknown): string[] => (value === undefined ? [] : [value].flat().map(String));

function megabytes(value: unknown) {
  if (value === undefined) {
    return 0;
  }

  const match = /^(\d+)\s*([mg]?)$/i.exec(String(value).trim());

  if (!match) {
    throw new Error(`invalid memory "${value}", use 512m or 8g`);
  }

  return Number(match[1]) * (match[2].toLowerCase() === "g" ? 1024 : 1);
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

const record = (value: unknown) => (isRecord(value) ? value : {});

function stepsOf(value: unknown, name: string): Record<string, unknown>[] {
  if (value === undefined || value === null) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new Error(`Stage "${name}" has invalid steps, use a list.`);
  }

  if (!value.every(isRecord)) {
    throw new Error(`Stage "${name}" has an invalid step, use "- run: command".`);
  }

  return value;
}

const JOB_KEYS = ["steps", "needs", "runs-on", "avoid", "tolerates", "image", "shell", "memory", "cpu", "shards", "timeout-secs", "retries"];

export function parseWorkflow(text: string) {
  const jobs = record(record(parse(text)).jobs);
  const names = Object.keys(jobs);

  if (!names.length) {
    throw new Error("the workflow has no jobs");
  }

  const stages = new Map<string, Stage>();

  for (const name of names) {
    const job = record(jobs[name]);
    const steps = stepsOf(job.steps, name);

    const extra = Object.keys(job).find((key) => !JOB_KEYS.includes(key));
    const field = steps.flatMap(Object.keys).find((key) => key !== "run");

    if (extra || field) {
      throw new Error(`Stage "${name}" has the unknown key "${extra ?? field}".`);
    }

    if (job.shell !== undefined && job.shell !== "sh" && job.shell !== "cmd") {
      throw new Error(`Stage "${name}" has the unknown shell "${job.shell}".`);
    }

    const command = steps
      .flatMap((step) => String(step.run ?? "").split("\n"))
      .map((line) => line.trim())
      .filter(Boolean)
      .join(" && ");

    if (!/^[\w-]+$/.test(name)) {
      throw new Error(`Stage "${name}" has an invalid name.`);
    }

    if (!command) {
      throw new Error(`Stage "${name}" has no steps.`);
    }

    const needs = many(job.needs);
    const unknown = needs.find((need) => !names.includes(need));
    const shards = Number(job.shards ?? 1);
    const retries = Number(job.retries ?? 0);
    const cpus = Number(job.cpu ?? 0);
    const timeoutSecs = Number(job["timeout-secs"] ?? 3600);

    if (unknown) {
      throw new Error(`Stage "${name}" depends on unknown stage "${unknown}".`);
    }

    if (!Number.isInteger(shards) || shards < 0) {
      throw new Error(`Stage "${name}" has an invalid number of shards.`);
    }

    if (!Number.isInteger(retries) || retries < 0 || retries > MAX_RETRIES) {
      throw new Error(`Stage "${name}" has invalid retries, use 0 to ${MAX_RETRIES}.`);
    }

    if (!(cpus >= 0 && cpus <= MAX_CPUS)) {
      throw new Error(`Stage "${name}" has an invalid cpu, use a number such as 0.5 or 2.`);
    }

    if (!Number.isInteger(timeoutSecs) || timeoutSecs < 1) {
      throw new Error(`Stage "${name}" has an invalid timeout-secs, use a number of seconds.`);
    }

    if (job.image !== undefined && job.image !== null && typeof job.image !== "string") {
      throw new Error(`Stage "${name}" has an invalid image, use its name between quotes.`);
    }

    stages.set(name, {
      command,
      needs,
      shards: Math.max(1, shards),
      runsOn: many(job["runs-on"]),
      avoid: many(job.avoid),
      tolerates: many(job.tolerates),
      image: job.image ?? "",
      shell: job.shell,
      memoryMb: megabytes(job.memory),
      timeoutSecs,
      retries,
      cpus,
    });
  }

  const resolved = new Set<string>();

  while (resolved.size < stages.size) {
    const next = names.filter((name) => !resolved.has(name) && stages.get(name)!.needs.every((need) => resolved.has(need)));

    if (!next.length) {
      throw new Error("the workflow has a dependency cycle");
    }

    next.forEach((name) => resolved.add(name));
  }

  return stages;
}

function toStage([name, stage]: [string, Stage]): NewStage {
  const { command, parts } = stage.when ? split(stage.command) : { command: stage.command, parts: {} };

  return {
    name,
    ...(stage.label ? { label: stage.label } : {}),
    ...(stage.summary ? { summary: stage.summary } : {}),
    needs: stage.needs,
    when: stage.when ?? "success",
    optional: !!stage.optional,
    groups: stage.groups ?? [],
    reports: !!stage.reports,
    shards: stage.shards,
    command,
    runs_on: labels(stage),
    ...(stage.image ? { image: stage.image } : {}),
    ...(stage.shell ? { shell: stage.shell } : {}),
    env: parts,
    memory_mb: stage.memoryMb,
    timeout_secs: stage.timeoutSecs,
    ...(stage.retries ? { retries: stage.retries } : {}),
    ...(stage.cpus ? { cpu_millis: millis(stage.cpus) } : {}),
    ...rules(stage),
  };
}

export async function runWorkflow(entries: [string, Stage][]) {
  try {
    return (await api.createWorkflow({ stages: entries.map(toStage) })).id;
  } catch (failure) {
    if (failure instanceof Failed && (failure.status === 404 || failure.status === 405)) {
      throw new Error("This server cannot run workflows. Update it to the version of this page.");
    }

    throw failure;
  }
}
