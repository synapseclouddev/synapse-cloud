import type { Argument, Statement } from "../groovy";
import { Unsupported } from "../shell";
import { workspacePath } from "./jobs";
import { argument, join } from "./syntax";
import type { Translator } from "./translator";
import type { Context, Job, Nest } from "./types";
import { constant, resolve } from "./values";

export function inDirectory(translator: Translator, args: Argument[], block: Statement[] | undefined, job: Job, context: Context, nest: Nest) {
  const path = constant(translator, argument(args, "path"), context, "the directory");
  const directory = join(context.directory, path);

  job.body.push(`mkdir -p ${workspacePath(directory)}`);

  nest(block ?? [], { ...context, directory });
}

export function withEnvironment(translator: Translator, args: Argument[], block: Statement[] | undefined, job: Job, context: Context, nest: Nest) {
  const local = new Map(context.local);

  for (const { value } of args[0]?.value.kind === "list" ? args[0].value.items : []) {
    const parts = value.kind === "text" ? value.parts : [];
    const [, variableName, rest] = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(typeof parts[0] === "string" ? parts[0] : "") ?? [];

    if (!variableName) {
      throw new Unsupported("withEnv takes a list of 'NAME=value'");
    }

    local.set(variableName, resolve(translator, { kind: "text", parts: [rest, ...parts.slice(1)] }, { ...context, local }));
  }

  nest(block ?? [], { ...context, local });
}

export function retry(translator: Translator, args: Argument[], block: Statement[] | undefined, job: Job, context: Context, nest: Nest) {
  const times = Number(constant(translator, argument(args, "count"), context, "the number of tries"));
  const number = ++translator.count;

  job.body.push("if sy_ok; then", `sy_try${number}=${times}`, "while :; do", "sy_code=0");
  nest(block ?? [], context);
  job.body.push(`sy_try${number}=$((sy_try${number} - 1))`, `if sy_ok || [ "$sy_try${number}" -le 0 ]; then break; fi`, "echo 'Trying again'", "done", "fi");
}

export function catchError(translator: Translator, name: string, args: Argument[], block: Statement[] | undefined, job: Job, context: Context, nest: Nest) {
  const result = constant(translator, argument(args, "buildResult", -1), context, "the result") || (name === "warnError" ? "UNSTABLE" : "FAILURE");

  job.body.push("if sy_ok; then", "sy_enter");
  nest(block ?? [], context);
  job.body.push(`sy_leave '' ${result === "FAILURE" ? 0 : 1}`, "fi");
}
