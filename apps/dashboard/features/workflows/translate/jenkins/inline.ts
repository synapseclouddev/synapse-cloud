import { condition } from "../expression";
import type { Call } from "../groovy";
import { Dynamic, quote, Unsupported } from "../shell";
import { cellsOf } from "./cells";
import { evaluateTests } from "./conditions";
import { noteTools, readEnvironment } from "./declarations";
import { stageList } from "./sections";
import { runSteps } from "./steps";
import { calls } from "./syntax";
import { attempt, type Translator } from "./translator";
import type { Context, Job, Stage } from "./types";

const POST = ["always", "success", "failure", "unsuccessful", "cleanup"];

export function inside(translator: Translator, stage: Stage, job: Job, context: Context) {
  const { sections } = stage;
  const own = context.where.startsWith("Stage") ? context : { ...context, where: stage.title };
  const when = sections.get("when") ? evaluateTests(translator, sections.get("when")!.block ?? [], own) : true;
  const title = quote(`Stage ${stage.name}`);

  if (!(when instanceof Dynamic) && condition(when) === "false") {
    job.body.push(`sy_skip ${title} ''`);

    return;
  }

  job.body.push(`if sy_ok && ${condition(when)}; then`, `sy_begin ${title}`, `export STAGE_NAME=${quote(stage.name)}`);

  if (sections.has("steps")) {
    runSteps(translator, sections.get("steps")!.block ?? [], job, own);
  } else if (sections.has("stages")) {
    sequence(translator, stageList(sections.get("stages"), `"${stage.name}"`), job, own);
  } else {
    together(translator, cellsOf(stage), job, own);
  }

  runPost(translator, sections.get("post"), job, own);
  job.body.push("else", `sy_skip ${title} ''`, "fi");
}

export function sequence(translator: Translator, stages: Stage[], job: Job, context: Context) {
  for (const stage of stages) {
    const where = stage.title;
    const start = job.body.length;

    attempt(
      translator,
      where,
      () => {
        if (stage.sections.has("input")) {
          throw new Unsupported("it waits for the answer of a person, which is not supported");
        }

        noteTools(translator, stage.sections.get("tools"), where);

        const local = new Map([...context.local, ...readEnvironment(translator, stage.sections.get("environment"), { ...context, where })]);

        inside(translator, stage, job, { ...context, local, where });
      },
      () => {
        job.body.length = start;
        job.body.push(`sy_skip ${quote(`${stage.name}: not supported`)} ''`);
      },
    );
  }
}

export function together(translator: Translator, stages: Stage[], job: Job, context: Context) {
  const numbers = stages.map((stage) => {
    const number = ++translator.count;

    job.body.push("(", `sy_fork ${number}`);
    sequence(translator, [stage], job, context);
    job.body.push('exit "$sy_code"', `) > "$sy_root/f/log${number}" 2>&1 &`, `sy_p${number}=$!`);

    return number;
  });

  translator.notes.change(`${context.where}: its parallel stages share one directory, so they run together on one node. Give each one its own agent to spread them`);
  numbers.forEach((number) => job.body.push(`sy_rc=0; wait "$sy_p${number}" || sy_rc=$?; cat "$sy_root/f/log${number}"; sy_end "$sy_rc" '' 0`));
}

export function runPost(translator: Translator, post: Call | undefined, job: Job, context: Context) {
  for (const item of postConditions(translator, post, context.where)) {
    const test = item.name === "success" ? "sy_ok" : item.name === "failure" || item.name === "unsuccessful" ? "! sy_ok" : "true";

    job.body.push(`if ${test}; then`, "sy_enter");
    runSteps(translator, item.block ?? [], job, { ...context, where: `${context.where}, "${item.name}"` });
    job.body.push("sy_leave '' 0", "fi");
  }
}

export function postConditions(translator: Translator, post: Call | undefined, where: string) {
  const found = calls(post?.block);

  for (const { name } of found.filter((item) => !POST.includes(item.name))) {
    translator.notes.change(`${where}: the "${name}" steps never run, Synapse has no such state`);
  }

  return POST.flatMap((name) => found.filter((item) => item.name === name));
}
