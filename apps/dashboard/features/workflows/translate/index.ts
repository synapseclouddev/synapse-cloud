import { parse } from "yaml";

import { translateGithub } from "./github";
import { Unreadable } from "./groovy";
import { translateJenkins } from "./jenkins";
import type { Options, Plan, Problem } from "./plan";
import { Unsupported } from "./shell";

export type Format = "synapse" | "github" | "jenkins";

const NATIVE_ONLY = ["image", "shell", "memory", "shards", "timeout-secs"];
const GITHUB_ROOT = ["on", "name", "run-name", "permissions", "env", "defaults", "concurrency"];
const GITHUB_JOB = ["uses", "strategy", "container", "services", "env", "if", "outputs", "permissions", "defaults", "timeout-minutes", "name"];
const GITHUB_STEP = ["uses", "with", "env", "if", "id", "name", "working-directory", "shell"];

const has = (value: unknown, names: string[]) => !!value && typeof value === "object" && names.some((name) => name in value);

const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});

export function detect(text: string): Format {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*(\/\/|#!).*$/gm, "");

  if (/^\s*pipeline\s*\{/m.test(code) || /^\s*node\b[^:\n]*\{/m.test(code) || /^\s*@Library\b/m.test(code)) {
    return "jenkins";
  }

  let document: unknown;

  try {
    document = parse(text);
  } catch {
    return /^\s*(-\s+)?uses:|^on:|\$\{\{/m.test(text) ? "github" : "synapse";
  }

  if (has(document, GITHUB_ROOT)) {
    return "github";
  }

  const jobs = Object.values(record(record(document).jobs)).map(record);

  const foreign = jobs.some(
    (job) =>
      has(job, GITHUB_JOB) ||
      (Array.isArray(job.steps) && job.steps.some((step: unknown) => has(step, GITHUB_STEP))) ||
      (!has(job, NATIVE_ONLY) && [job["runs-on"]].flat().some((label) => /^(ubuntu|windows|macos)-|\$\{\{/.test(String(label)))),
  );

  return foreign ? "github" : "synapse";
}

export const EMPTY: Plan = { stages: [], notes: [], parameters: [], sources: [], checkout: false };

export async function translate(text: string, format: "github" | "jenkins", options: Options): Promise<{ plan: Plan; problem: Problem | null }> {
  try {
    const plan = format === "github" ? await translateGithub(text, options) : translateJenkins(text, options);
    const runnable = plan.stages.some(([, stage]) => stage.when !== "never");

    return { plan, problem: runnable ? null : { message: "Nothing here can run on the cluster" } };
  } catch (failure) {
    const { message, line, linePos } = failure as Error & { line?: number; linePos?: { line: number; col: number }[] };

    if (failure instanceof Unreadable || failure instanceof Unsupported) {
      return { plan: EMPTY, problem: { message, line } };
    }

    return { plan: EMPTY, problem: { message: message.split("\n")[0].replace(/ at line \d+, column \d+:?$/, ""), line: linePos?.[0].line, column: linePos?.[0].col } };
  }
}

export type { Entry, Note, Options, Parameter, Plan, Problem, Read } from "./plan";
