import { Lookup, type Contexts } from "../expression";
import { matrices } from "../matrix";
import { variable, type Json } from "../shell";
import { unsupported } from "../unsupported";
import { sharedContexts } from "./contexts";
import { buildJob } from "./job";
import { IGNORED_JOB_KEYS, JOB_KEYS } from "./keys";
import { reusable } from "./reusable";
import { checkKeys, idle, type Translator } from "./translator";
import type { Doc, Flow, Group } from "./types";
import { evaluated, key, known, leaves, many, record } from "./values";

const MAX_JOBS = 256;

export async function runJobs(translator: Translator, doc: Doc, flow: Flow): Promise<Map<string, Group>> {
  const jobs = record(doc.jobs);
  const groups = new Map<string, Group>();
  const waiting = new Set(Object.keys(jobs));

  if (!waiting.size) {
    throw new Error("the workflow has no jobs");
  }

  for (const [id, job] of Object.entries(jobs)) {
    const unknown = many(record(job).needs).find((need) => !(need in jobs));

    if (unknown) {
      throw new Error(`Stage "${id}" depends on unknown stage "${unknown}".`);
    }
  }

  while (waiting.size) {
    const ready = [...waiting].filter((id) => many(record(jobs[id]).needs).every((need) => groups.has(need)));

    if (!ready.length) {
      throw new Error("the workflow has a dependency cycle");
    }

    for (const id of ready) {
      groups.set(id, await runJob(translator, id, record(jobs[id]), doc, flow, groups));
      waiting.delete(id);
    }
  }

  return groups;
}

export async function runJob(translator: Translator, id: string, job: Doc, doc: Doc, flow: Flow, done: Map<string, Group>): Promise<Group> {
  const where = `Job "${flow.label}${id}"`;
  const group: Group = { key: key(`${flow.prefix}${id}`), stages: [], outputs: () => "" };
  const direct = many(job.needs);
  const needs = direct.length ? direct.flatMap((need) => done.get(need)!.stages) : flow.needs;
  const strategy = record(job.strategy);

  checkKeys(translator, job, JOB_KEYS, IGNORED_JOB_KEYS, where);

  const contexts: Contexts = {
    ...sharedContexts(translator, flow.inputs, id),
    needs: new Lookup((need) => {
      const found = direct.includes(need) ? done.get(need) : undefined;

      return found ? new Lookup((field) => (field === "result" ? variable(`SYNAPSE_RESULT_${found.key}`) : field === "outputs" ? new Lookup(found.outputs) : null)) : null;
    }),
  };

  const attempt = async (label: string, action: () => Promise<void> | void) => {
    try {
      await action();
    } catch (failure) {
      const { message } = unsupported(failure);
      const stage = translator.names.next(`${flow.prefix}${id}`);

      translator.notes.gap(`Job "${label}": ${message}`);
      idle(translator, stage, label, "Not supported", needs, [...flow.groups, group.key]);
      group.stages.push(stage);
    }
  };

  let rows: Record<string, Json>[] = [];

  await attempt(`${flow.label}${id}`, () => {
    rows = matrixRows(strategy, contexts);
  });

  if (translator.stages.length + rows.length > MAX_JOBS) {
    throw new Error(`the workflow makes more than ${MAX_JOBS} jobs`);
  }

  if (rows.length > 1 && strategy["fail-fast"] !== false) {
    translator.notes.change("When one job of a matrix fails, the others keep running");
  }

  if (strategy["max-parallel"] !== undefined) {
    translator.notes.change(`${where}: "max-parallel" has no effect`);
  }

  for (const [index, matrix] of rows.entries()) {
    const parts = strategy.matrix === undefined ? [] : leaves(matrix);
    const label = `${flow.label}${id}${parts.length ? ` (${parts.join(", ")})` : ""}`;
    const local: Contexts = { ...contexts, matrix, strategy: { "job-index": index, "job-total": rows.length, "fail-fast": strategy["fail-fast"] !== false } };

    await attempt(label, () =>
      job.uses ? reusable(translator, job, id, parts.join("-"), label, local, flow, group, needs, (called, inner) => runJobs(translator, called, inner)) : buildJob(translator, job, id, parts.join("-"), label, doc, local, flow, group, needs),
    );
  }

  return group;
}

function matrixRows(strategy: Doc, contexts: Contexts) {
  const resolve = (value: unknown): Json => {
    if (Array.isArray(value)) {
      return value.map(resolve);
    }

    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, resolve(item)]));
    }

    return value === null ? null : known(evaluated(value, contexts), "the matrix");
  };

  return strategy.matrix === undefined ? [{}] : matrices(resolve(strategy.matrix));
}
