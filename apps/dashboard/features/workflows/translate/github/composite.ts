import { Lookup, template } from "../expression";
import { Dynamic, quote, string } from "../shell";
import type { Scope, Step } from "./types";
import type { Action } from "./uses";
import { record, results } from "./values";

export async function runComposite(step: Step, action: Action, label: string) {
  const { raw, id, scope, build, functions, env, soft, ran, remember, wrap, nest } = step;
  const { local, source, values, runs, metadata, base, fetch, inner } = action;

  const nested: Scope = {
    id: `${scope.id}${string(raw.id ?? `n${++build.count}`)}.`,
    label: `${scope.label}, ${label}`,
    inputs: values,
    steps: new Map(),
    env: new Map([...scope.env, ...env]),
    action: new Dynamic(base),
    source: local ? scope.source : source,
    defaults: {},
    depth: scope.depth + 1,
  };

  const start = build.body.length;

  await nest(Array.isArray(runs.steps) ? runs.steps.map(record) : [], nested);

  const lines = build.body.splice(start);
  const files = !local && /action_path/i.test(JSON.stringify(runs));
  const outputs = new Map(Object.entries(record(metadata.outputs)).map(([item, spec]) => [item.toLowerCase(), string(record(spec).value ?? "")]));

  wrap(["sy_enter", ...(files ? [`${fetch} || sy_code=1`] : []), `export GITHUB_ACTION_PATH=${base}`, ...lines, `sy_leave ${quote(id)} ${soft}`]);

  remember({
    ...ran,
    outputs: new Lookup((item) => template(outputs.get(item.toLowerCase()) ?? "", { ...inner, steps: results(nested.steps) }, functions)),
  });
}
