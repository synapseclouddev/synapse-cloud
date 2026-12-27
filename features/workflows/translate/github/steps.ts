import { evaluate, Lookup, template, truthy, unwrap, type Contexts } from "../expression";
import { Dynamic, IDENTIFIER, quote, string, Unsupported, variable, word, type Value } from "../shell";
import { unsupported } from "../unsupported";
import { STATUS, STEP_STATUS } from "./condition";
import { STEP_KEYS } from "./keys";
import { runScript } from "./run";
import { checkKeys, type Translator } from "./translator";
import type { Build, Doc, Result, Scope, Step } from "./types";
import { runUses } from "./uses";
import { evaluated, flag, known, lookup, record, results } from "./values";
import { exportNamed, variables } from "./variables";

export const SKIPPED: Result = { outcome: "skipped", conclusion: "skipped", outputs: new Lookup(() => "") };

export async function runSteps(translator: Translator, list: Doc[], scope: Scope, build: Build) {
  for (const [index, raw] of list.entries()) {
    const step = record(raw);
    const title = string(step.name ?? step.uses ?? string(step.run ?? "").trim().split("\n")[0]) || `step ${index + 1}`;
    const where = `${scope.label}, step "${title.slice(0, 80)}"`;
    const id = step.id ? `${scope.id}${string(step.id)}` : "";
    const start = build.body.length;

    if (step["timeout-minutes"] !== undefined) {
      translator.notes.change("The time limit of a single step has no effect, the one of the job does");
    }

    checkKeys(translator, step, [...STEP_KEYS, "timeout-minutes"], [], where);

    try {
      await runStep(translator, step, id, title, where, scope, build);
    } catch (failure) {
      const { message } = unsupported(failure);

      build.body.length = start;
      build.body.push(`sy_skip ${quote(`${title}: not supported`)} ${quote(id)}`);
      translator.notes.gap(`${where}: ${message}`);
      scope.steps.set(string(step.id ?? ""), SKIPPED);
    }
  }
}

export async function runStep(translator: Translator, raw: Doc, id: string, title: string, where: string, scope: Scope, build: Build) {
  const functions = STEP_STATUS;
  const outer = stepContexts(scope, build);
  const inherited = outer.env as Lookup;
  const env = variables(raw.env, outer, functions);
  const contexts: Contexts = { ...outer, env: new Lookup((name) => env.get(name) ?? inherited.get(name)) };

  const test = raw.if === undefined ? true : evaluate(unwrap(string(raw.if)) || "true", contexts, functions);
  const name = word(raw.name ? template(string(raw.name), contexts, functions) : title);
  const remember = (result: Result) => scope.steps.set(string(raw.id ?? ""), result);

  if (!(test instanceof Dynamic) && !truthy(test)) {
    build.body.push(`sy_skip ${name} ${quote(id)}`);
    remember(SKIPPED);

    return;
  }

  const tests = [STATUS.test(string(raw.if ?? "")) ? "" : "sy_ok", test instanceof Dynamic ? test.test : ""].filter(Boolean);
  const soft = flag(known(evaluated(raw["continue-on-error"] ?? false, contexts, functions), "continue-on-error")) ? 1 : 0;
  const ran = stepResult(id);

  const wrap = (lines: string[]) =>
    void build.body.push(`if ${tests.join(" && ") || "true"}; then`, `sy_begin ${name}`, ...lines, "else", `sy_skip ${name} ${quote(id)}`, "fi");

  const settle = (lines: string[]) => {
    wrap(["sy_rc=0", ...lines, `sy_end "$sy_rc" ${quote(id)} ${soft}`]);
    remember(ran);
  };

  const exported = exportNamed(translator, new Map([...scope.env, ...env]), where);
  const nest = (list: Doc[], nested: Scope) => runSteps(translator, list, nested, build);
  const step: Step = { raw, id, title, where, scope, build, contexts, functions, env, exported, soft, ran, remember, wrap, settle, nest };

  if (raw.run !== undefined) {
    runScript(step);

    return;
  }

  if (!raw.uses) {
    throw new Unsupported('it has neither "run" nor "uses"');
  }

  await runUses(translator, step);
}

function stepContexts(scope: Scope, build: Build): Contexts {
  const github = build.contexts.github as Lookup;

  const inherited = new Lookup((name) => {
    const inner = scope.env.get(name);

    if (inner !== undefined) {
      return inner;
    }

    return build.open && IDENTIFIER.test(name) ? variable(name) : (build.env.get(name) ?? null);
  });

  return {
    ...build.contexts,
    inputs: lookup(scope.inputs),
    steps: results(scope.steps),
    github: new Lookup((name) => {
      const own: Record<string, Value> = { action_path: scope.action, action_ref: scope.source.ref, action_repository: scope.source.repository };

      return own[name.toLowerCase()] ?? github.get(name);
    }),
    env: inherited,
  };
}

function stepResult(id: string): Result {
  const mark = (field: string) => new Dynamic(`"$(sy_get ${quote(id)} .${field})"`);

  return {
    outcome: mark("outcome"),
    conclusion: mark("conclusion"),
    outputs: new Lookup((output) => new Dynamic(`"$(sy_get ${quote(id)} ${quote(output)})"`)),
  };
}
