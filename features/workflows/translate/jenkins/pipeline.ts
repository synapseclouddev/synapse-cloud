import { Unreadable, type Call, type Statement } from "../groovy";
import type { Plan } from "../plan";
import { Unsupported } from "../shell";
import { readAgent } from "./agent";
import { noteTools, readEnvironment } from "./declarations";
import { runPost } from "./inline";
import { jobEntry } from "./jobs";
import { PIPELINE, readSections, stageList } from "./sections";
import { readSettings } from "./settings";
import { afterStages, arrange } from "./stages";
import { attempt, type Translator } from "./translator";
import type { Context, Workspace } from "./types";
import { resolve } from "./values";

export function runPipeline(translator: Translator, statements: Statement[]): Plan {
  const pipeline = statements.findIndex((item) => item.kind === "call" && item.name === "pipeline");

  if (pipeline < 0) {
    throw new Unreadable("only declarative pipelines are supported: a Jenkinsfile with pipeline { } at the top", statements[0]?.line ?? 1);
  }

  const context: Context = { env: new Map(), local: new Map(), names: translator.globals, directory: "", where: "The pipeline" };

  for (const [index, item] of statements.entries()) {
    if (index === pipeline) {
      continue;
    }

    const where = `Line ${item.line}`;

    attempt(translator, where, () => {
      if (item.kind !== "assign") {
        throw new Unsupported(`code ${index < pipeline ? "before" : "after"} pipeline { } is scripted, which is not supported`);
      }

      translator.globals.set(item.name, resolve(translator, item.value, context));
    });
  }

  const sections = readSections((statements[pipeline] as Call).block, PIPELINE, "the pipeline");

  readSettings(translator, sections, context);
  noteTools(translator, sections.get("tools"), "The pipeline");
  context.env = readEnvironment(translator, sections.get("environment"), context);

  if (!sections.has("agent")) {
    throw new Unreadable("the pipeline has no agent", (statements[pipeline] as Call).line);
  }

  if (translator.checkout && !translator.options.repository.trim()) {
    translator.notes.change("No code is checked out: fill in the repository to get what Jenkins checks out by itself");
  }

  const workspace: Workspace = { agent: readAgent(translator, sections.get("agent")!, context, { labels: [], image: "" }), job: null, used: false };
  const stages = stageList(sections.get("stages"), "stages");

  if (!stages.length) {
    throw new Unreadable("the pipeline has no stages", (statements[pipeline] as Call).line);
  }

  const ends = arrange(translator, stages, workspace, [], context, []);
  const post = sections.get("post");

  if (translator.jobs.length === 1 && workspace.job) {
    runPost(translator, post, workspace.job, context);
  } else if (post) {
    afterStages(translator, post, workspace, ends, context, "Pipeline");
  }

  translator.stages.push(...translator.jobs.map((job) => jobEntry(translator, job)));

  return { stages: translator.stages, notes: translator.notes.list(), parameters: translator.parameters, checkout: translator.code, sources: [...translator.sources].sort() };
}
