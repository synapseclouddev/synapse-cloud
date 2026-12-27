import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { detect, translate, type Options } from "@/features/workflows/translate";
import { split, type Stage } from "@/lib/jobs";

const root = fileURLToPath(new URL("./fixtures/pipelines/", import.meta.url));

export const fixture = (path: string) => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");

export const readFixture: Options["read"] = async (repository, _, path) => {
  const file = join(root, repository, path);

  return existsSync(file) ? readFileSync(file, "utf8") : null;
};

export async function plan(text: string, options: Partial<Options> = {}) {
  const format = detect(text);

  if (format === "synapse") {
    throw new Error("the text is in the format of Synapse");
  }

  const { plan, problem } = await translate(text, format, { repository: "", ref: "", inputs: {}, read: readFixture, ...options });

  return { ...plan, problem, stage: (name: string) => plan.stages.find(([item]) => item === name)?.[1] };
}

export const gaps = (notes: { level: string; message: string }[]) => notes.filter((note) => note.level === "gap").map((note) => note.message);

const [program, ...before] = process.env.SYNAPSE_SH ? [process.env.SYNAPSE_SH, "sh"] : ["sh"];

export function execute(stage: Stage, env: Record<string, string> = {}, edit = (command: string) => command) {
  const directory = mkdtempSync(join(realpathSync(tmpdir()), "synapse-test-"));
  const { command, parts } = split(edit(stage.command));

  try {
    const { status, stdout } = spawnSync(program, [...before, "-c", `exec 2>&1\n${command}`], { cwd: directory, env: { ...process.env, ...parts, ...env }, encoding: "utf8", maxBuffer: 1 << 26 });

    return { status, log: stdout.replaceAll("\r\n", "\n") };
  } finally {
    rmSync(directory, { recursive: true, force: true, maxRetries: 5 });
  }
}

export function readReport(log: string, group: string) {
  const outputs: Record<string, string> = {};

  for (const [, name, value] of log.matchAll(/^::synapse-output::(\w+)::([A-Za-z0-9+/=]*)$/gm)) {
    outputs[`SYNAPSE_OUTPUT_${group}_${name}`] = Buffer.from(value, "base64").toString("utf8").replaceAll("\\", "\x01");
  }

  return { outputs, skipped: /^::synapse-skipped::$/m.test(log) };
}

export async function run(text: string, options: Partial<Options> = {}, env: Record<string, string> = {}) {
  const { stages, notes, problem } = await plan(text, options);

  if (problem) {
    throw new Error(problem.message);
  }

  return { ...execute(stages[0][1], env), notes };
}
