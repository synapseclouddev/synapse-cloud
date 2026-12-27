import { parse } from "yaml";

import { Lookup, template, type Contexts } from "../expression";
import { string, Unsupported, variable, type Value } from "../shell";
import { gate } from "./condition";
import { readFile } from "./files";
import { MAX_DEPTH, idle, type Translator } from "./translator";
import type { Doc, Flow, Group } from "./types";
import { evaluated, lookup, record } from "./values";
import { variables } from "./variables";

export async function reusable(translator: Translator, job: Doc, id: string, suffix: string, label: string, contexts: Contexts, flow: Flow, group: Group, needs: string[], nest: (doc: Doc, flow: Flow) => Promise<Map<string, Group>>) {
  const uses = string(job.uses);
  const local = uses.startsWith("./");
  const match = /^([\w.-]+\/[\w.-]+)\/(.+)@(.+)$/.exec(uses);

  if (!local && !match) {
    throw new Unsupported(`cannot read the reusable workflow "${uses}"`);
  }

  if (flow.depth >= MAX_DEPTH) {
    throw new Unsupported("the reusable workflows are nested too deep");
  }

  const { when, test } = gate(job.if, contexts, needs);

  if (test) {
    throw new Unsupported("its condition depends on a value that is known only while the jobs run");
  }

  if (when === "never" || flow.when === "never") {
    const stage = translator.names.next(`${flow.prefix}${id}${suffix ? `-${suffix}` : ""}`);

    idle(translator, stage, label, "Its condition is false", needs, [...flow.groups, group.key]);
    group.stages.push(stage);

    return;
  }

  translator.checkout ||= local;

  const source = local ? flow.source : { repository: match![1], ref: match![3] };
  const text = await readFile(translator, source, local ? uses.slice(2) : match![2]);

  if (text === null) {
    throw new Unsupported(`cannot read ${uses}: the file does not exist or the repository is private`);
  }

  const doc = record(parse(text));
  const spec = record(record(doc.on).workflow_call);
  const given = variables(job.with, contexts);

  const inputs = new Map<string, Value>(
    Object.entries(record(spec.inputs)).map(([name, value]) => [name, given.get(name) ?? evaluated(record(value).default ?? (record(value).type === "boolean" ? false : ""), contexts)]),
  );

  if (!local) {
    translator.sources.add(uses);
  }

  const inner = await nest(doc, {
    source,
    inputs,
    prefix: `${flow.prefix}${id}-${suffix ? `${suffix}-` : ""}`,
    label: `${label} / `,
    needs,
    when,
    groups: [...flow.groups, group.key],
    depth: flow.depth + 1,
  });

  group.stages.push(...[...inner.values()].flatMap((item) => item.stages));

  const outputs = new Map(Object.entries(record(spec.outputs)).map(([name, value]) => [name.toLowerCase(), string(record(value).value ?? "")]));

  const called = new Lookup((name) => {
    const item = inner.get(name);

    return item ? new Lookup((field) => (field === "outputs" ? new Lookup(item.outputs) : field === "result" ? variable(`SYNAPSE_RESULT_${item.key}`) : null)) : null;
  });

  group.outputs = (name) => template(outputs.get(name.toLowerCase()) ?? "", { ...contexts, inputs: lookup(inputs), jobs: called });
}
