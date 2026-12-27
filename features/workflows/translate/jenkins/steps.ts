import { condition } from "../expression";
import type { Statement } from "../groovy";
import { Dynamic, quote, Unsupported, variable, word } from "../shell";
import { catchError, inDirectory, retry, withEnvironment } from "./blocks";
import { checkoutScm, git, scriptStep, single, writeFile } from "./commands";
import { workspacePath } from "./jobs";
import { argument, MINUTES } from "./syntax";
import { attempt, type Translator } from "./translator";
import type { Context, Job } from "./types";
import { constant, resolve } from "./values";

const WRAPPERS = new Set(["script", "timestamps", "ansiColor", "timeout", "wrap", "lock"]);

export function runSteps(translator: Translator, statements: Statement[], job: Job, context: Context) {
  for (const item of statements) {
    const start = job.body.length;
    const name = item.kind === "call" ? item.name || "expression" : item.kind === "if" ? "if" : item.name;

    attempt(
      translator,
      `${context.where}, line ${item.line}`,
      () => runStep(translator, item, job, context),
      () => {
        job.body.length = start;
        job.body.push(`sy_skip ${quote(`${name}: not supported`)} ''`);
      },
    );
  }
}

export function runStep(translator: Translator, item: Statement, job: Job, context: Context) {
  if (item.kind === "assign") {
    assign(translator, item, job, context);

    return;
  }

  if (item.kind === "if") {
    branch(translator, item, job, context);

    return;
  }

  const { name, args, block } = item;

  if (item.broken) {
    throw new Unsupported(`scripted code is not supported (${item.broken})`);
  }

  if (WRAPPERS.has(name) && block) {
    if (name === "timeout" || name === "lock") {
      translator.notes.change(`The step "${name}" has no effect, its content runs`);
    }

    runSteps(translator, block, job, context);

    return;
  }

  const place = workspacePath(context.directory);
  const nest = (statements: Statement[], inner: Context) => runSteps(translator, statements, job, inner);

  switch (name) {
    case "sh":
    case "bat":
    case "powershell":
    case "pwsh":
      return single(job, scriptStep(translator, name, args, job, context, place));

    case "echo":
      return void job.body.push(`sy_ok && printf '%s\\n' ${word(resolve(translator, argument(args, "message")!, context))}`);

    case "error":
      return void job.body.push(`sy_ok && { printf '%s\\n' ${word(resolve(translator, argument(args, "message")!, context))}; sy_code=1; }`);

    case "sleep": {
      const time = Number(constant(translator, argument(args, "time"), context, "the time"));
      const unit = constant(translator, argument(args, "unit", -1), context, "the unit") || "SECONDS";

      return void job.body.push(`sy_ok && sleep ${Math.round(time * (MINUTES[unit] ?? 1 / 60) * 60)}`);
    }

    case "checkout":
      return checkoutScm(translator, args, job, context);

    case "git":
      return git(translator, args, job, context);

    case "dir":
      return inDirectory(translator, args, block, job, context, nest);

    case "withEnv":
      return withEnvironment(translator, args, block, job, context, nest);

    case "retry":
      return retry(translator, args, block, job, context, nest);

    case "catchError":
    case "warnError":
      return catchError(translator, name, args, block, job, context, nest);

    case "writeFile":
      return writeFile(translator, args, job, context);

    case "deleteDir":
    case "cleanWs":
      return void job.body.push(`(cd ${name === "cleanWs" ? '"$WORKSPACE"' : place} && rm -rf ./* ./.[!.]*)`);
  }

  throw new Unsupported(name ? `the step "${name}" is not supported` : "scripted code is not supported");
}

function assign(translator: Translator, item: Extract<Statement, { kind: "assign" }>, job: Job, context: Context) {
  const value = resolve(translator, item.value, context);

  if (item.name.startsWith("env.")) {
    const name = item.name.slice(4);

    job.body.push(`export ${name}=${word(value)}`);
    context.local.set(name, variable(name));
  } else {
    context.names.set(item.name, value);
  }
}

function branch(translator: Translator, item: Extract<Statement, { kind: "if" }>, job: Job, context: Context) {
  const test = resolve(translator, item.test, context);

  if (!(test instanceof Dynamic)) {
    runSteps(translator, condition(test) === "true" ? item.yes : item.no, job, context);

    return;
  }

  job.body.push(`if ${test.test}; then`, ":");
  runSteps(translator, item.yes, job, context);
  job.body.push("else", ":");
  runSteps(translator, item.no, job, context);
  job.body.push("fi");
}
