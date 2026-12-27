import type { Argument } from "../groovy";
import { CMD, exportable, PLAIN_BASH, POWERSHELL, scriptLines } from "../script";
import { Dynamic, string, Unsupported, word, type Value } from "../shell";
import { clone, workspacePath } from "./jobs";
import { argument, join } from "./syntax";
import type { Translator } from "./translator";
import type { Context, Job } from "./types";
import { constant, resolve } from "./values";

export const single = (job: Job, lines: string[]) => void job.body.push("if sy_ok; then", "sy_rc=0", ...lines, 'sy_end "$sy_rc" "" 0', "fi");

export function checkoutScm(translator: Translator, args: Argument[], job: Job, context: Context) {
  const target = args[0]?.value;

  if (!target || target.kind !== "name" || target.name !== "scm") {
    throw new Unsupported("only \"checkout scm\" is supported");
  }

  translator.code = true;

  if (!translator.options.repository.trim()) {
    throw new Unsupported("fill in the repository to check out the code");
  }

  single(job, [`${clone(translator.options.repository, translator.options.ref, true, context.directory)} || sy_rc=$?`]);
}

export function git(translator: Translator, args: Argument[], job: Job, context: Context) {
  const url = constant(translator, argument(args, "url"), context, "the repository");
  const branch = constant(translator, argument(args, "branch", -1), context, "the branch");

  if (args.some((entry) => entry.name === "credentialsId")) {
    translator.notes.change(`${context.where}: the credentials of "git" are not used, the node uses its own`);
  }

  single(job, [`${clone(url, branch, false, context.directory)} || sy_rc=$?`]);
}

export function writeFile(translator: Translator, args: Argument[], job: Job, context: Context) {
  const file = join(context.directory, constant(translator, argument(args, "file", -1), context, "the file"));

  single(job, [`printf '%s' ${word(resolve(translator, argument(args, "text", -1)!, context))} > ${workspacePath(file)} || sy_rc=$?`]);
}

export function scriptStep(translator: Translator, name: string, args: Argument[], job: Job, context: Context, place: string) {
  if (args.some((item) => item.name === "returnStdout" || item.name === "returnStatus")) {
    throw new Unsupported(`"${name}" that returns a value is scripted code, which is not supported`);
  }

  const source = argument(args, "script");

  if (!source) {
    throw new Unsupported(`"${name}" has no script`);
  }

  const body = resolve(translator, source, context);
  const text = body instanceof Dynamic ? body.word : string(body);
  const local = exportable(context.local);
  const run = (file: string, line: string, content: Value) => scriptLines(file, word(content), local, place, line);

  if (name === "sh") {
    job.scripts.push(text);

    const shebang = /^\s*#!.*\b(bash|python3?|perl|ruby|node)\b/.exec(typeof body === "string" ? body : "")?.[1];

    if (shebang === "bash") {
      return run("step.sh", PLAIN_BASH, (body as string).trimStart());
    }

    return run("step.sh", shebang ? `exec ${shebang} "$RUNNER_TEMP/step.sh"` : 'exec sh -xe "$RUNNER_TEMP/step.sh"', body);
  }

  if (name === "bat") {
    job.windows = true;

    return run("step", CMD, body);
  }

  job.windows ||= name === "powershell";

  return run("step.ps1", POWERSHELL, body);
}
