import { parse } from "yaml";

import type { Options, Plan } from "../plan";
import { string, type Value } from "../shell";
import { runJobs } from "./jobs";
import { IGNORED_WORKFLOW_KEYS, WORKFLOW_KEYS } from "./keys";
import { parameters } from "./parameters";
import { checkKeys, Translator } from "./translator";
import { record } from "./values";

const USES_CODE = /\bgithub\.(ref|ref_name|repository|repository_owner|event\.repository)\b|\bGITHUB_(REF|REPOSITORY)/;

export async function translateGithub(text: string, options: Options): Promise<Plan> {
  const doc = record(parse(text));
  const translator = new Translator(options, string(doc.name ?? "workflow"));
  const fields = parameters(doc);
  const inputs = new Map<string, Value>();

  for (const field of fields) {
    const value = options.inputs[field.name] ?? field.value;

    inputs.set(field.name, field.type === "boolean" ? value === "true" : value);

    if (field.required && !value) {
      translator.notes.change(`The required input "${field.name}" is empty`);
    }
  }

  checkKeys(translator, doc, WORKFLOW_KEYS, IGNORED_WORKFLOW_KEYS, "The workflow");

  await runJobs(translator, doc, { source: translator.root, inputs, prefix: "", label: "", needs: [], when: "success", groups: [], depth: 0 });

  const uses = (name: string) => translator.stages.some(([, stage]) => stage.command.includes(`${name}() {`));

  if (uses("sy_setup_python")) {
    translator.sources.add("uv and Python, from github.com/astral-sh");
  }

  if (uses("sy_setup_node")) {
    translator.sources.add("Node.js, from nodejs.org");
  }

  return { stages: translator.stages, notes: translator.notes.list(), parameters: fields, sources: [...translator.sources].sort(), checkout: translator.checkout || USES_CODE.test(text) };
}
