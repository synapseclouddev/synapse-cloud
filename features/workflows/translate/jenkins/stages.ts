import { condition } from "../expression";
import type { Call } from "../groovy";
import { Dynamic, quote, Unsupported, type Value } from "../shell";
import { readAgent } from "./agent";
import { cellsOf } from "./cells";
import { evaluateTests } from "./conditions";
import { noteTools, readEnvironment } from "./declarations";
import { inside, postConditions } from "./inline";
import { openJob } from "./jobs";
import { children, ownsAgent, stageList } from "./sections";
import { runSteps } from "./steps";
import { attempt, type Translator } from "./translator";
import type { Context, Job, Stage, When, Workspace } from "./types";

export function arrange(translator: Translator, stages: Stage[], workspace: Workspace, needs: string[], context: Context, guards: Value[]): string[] {
  let current = needs;

  for (const stage of stages) {
    const where = stage.title;
    const inner: Context = { ...context, where };
    const count = translator.jobs.length;

    attempt(translator, where, () => {
      current = placeStage(translator, stage, workspace, current, inner, guards);
    }, () => {
      translator.jobs.length = Math.max(count, workspace.job ? translator.jobs.indexOf(workspace.job) + 1 : 0);
      workspace.job?.body.push(`sy_skip ${quote(`${stage.name}: not supported`)} ''`);
    });
  }

  return current;
}

export function placeStage(translator: Translator, stage: Stage, outer: Workspace, needs: string[], context: Context, guards: Value[]): string[] {
  const { sections } = stage;
  const cells = sections.has("parallel") || sections.has("matrix");
  const nested = sections.get("stages");

  if (sections.has("input")) {
    throw new Unsupported("it waits for the answer of a person, which is not supported");
  }

  noteTools(translator, sections.get("tools"), context.where);

  if (sections.has("options")) {
    translator.notes.change(`${context.where}: its options have no effect`);
  }

  const own = sections.get("agent");
  const local = new Map([...context.local, ...readEnvironment(translator, sections.get("environment"), context)]);
  const inner: Context = { ...context, local };
  const agent = own ? readAgent(translator, own, inner, outer.agent) : outer.agent;
  const workspace: Workspace = own && agent ? { agent, job: null, used: false } : outer;

  if (!sections.has("steps") && !cells && !nested) {
    throw new Unsupported("it has no steps");
  }

  if (own && workspace !== outer) {
    outer.job = null;
  }

  if ((cells || nested) && children(stage).some((child) => ownsAgent(child) || (cells && ownsAgent(stage)))) {
    return spread(translator, stage, workspace, needs, inner, guards);
  }

  if (!workspace.job) {
    if (workspace.used) {
      translator.notes.change(`${context.where} starts in a new directory: files of the stages before are not there`);
    }

    workspace.job = openJob(translator, workspace, needs, stage.name, inner);
    workspace.used = true;
    guard(workspace.job, guards);
  }

  inside(translator, stage, workspace.job, inner);
  workspace.job.stages++;

  return [workspace.job.name];
}

export function guard(job: Job, guards: Value[]) {
  const tests = guards.filter((value) => value instanceof Dynamic).map((value) => value.test);

  if (tests.length) {
    job.body.unshift(`{ ${tests.join(" && ")}; } || { echo 'The condition of the stage is false'; exit 0; }`);
  }
}

export function spread(translator: Translator, stage: Stage, workspace: Workspace, needs: string[], context: Context, guards: Value[]) {
  const { sections } = stage;
  const when = sections.get("when") ? evaluateTests(translator, sections.get("when")!.block ?? [], context) : true;

  if (!(when instanceof Dynamic) && condition(when) === "false") {
    return needs;
  }

  const inner = [...guards, when];
  let ends: string[];

  if (sections.has("stages")) {
    ends = arrange(translator, stageList(sections.get("stages"), `"${stage.name}"`), workspace, needs, context, inner);
  } else {
    ends = cellsOf(stage).flatMap((cell) => {
      const own: Workspace = { agent: workspace.agent, job: null, used: false };

      return arrange(translator, [cell], own, needs, context, inner);
    });

    workspace.job = null;
  }

  return afterStages(translator, sections.get("post"), workspace, ends, context, stage.name);
}

export function afterStages(translator: Translator, post: Call | undefined, workspace: Workspace, needs: string[], context: Context, name: string) {
  for (const item of postConditions(translator, post, context.where)) {
    const place: Workspace = { agent: workspace.agent, job: null, used: false };
    const when: When = item.name === "success" ? "success" : item.name === "failure" || item.name === "unsuccessful" ? "failure" : "always";
    const job = openJob(translator, place, needs, `${name} ${item.name}`, context, when);

    translator.notes.change(`${context.where}: the "${item.name}" steps run in a new directory, files of the stages are not there`);
    runSteps(translator, item.block ?? [], job, { ...context, where: `${context.where}, "${item.name}"` });
  }

  return needs;
}
