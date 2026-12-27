import { BUILTINS, type Inputs } from "../builtins";
import type { Contexts } from "../expression";
import { Dynamic, quote, string, Unsupported, word, words } from "../shell";
import { runComposite } from "./composite";
import { dockerAction, dockerRun } from "./docker";
import { readAction } from "./files";
import { runJavascript } from "./javascript";
import { MAX_DEPTH, type Translator } from "./translator";
import type { Doc, Source, Step } from "./types";
import { evaluated, known, lookup, record } from "./values";
import { variables } from "./variables";

export interface Action {
  local: boolean;
  source: Source;
  path: string;
  given: Inputs;
  values: Inputs;
  runs: Doc;
  metadata: Doc;
  directory: string;
  base: string;
  fetch: string;
  inner: Contexts;
}

export async function runUses(translator: Translator, step: Step) {
  const { raw, scope, build, contexts, functions, env, settle } = step;
  const uses = string(raw.uses);
  const given: Inputs = new Map([...variables(raw.with, contexts, functions)].map(([item, value]) => [item.toLowerCase(), value]));

  if (uses.startsWith("docker://")) {
    const entry = given.get("entrypoint");
    const args = words(string(known(given.get("args") ?? "", "args"))).map(quote);

    settle(dockerRun(translator, build, uses.slice(9), new Map([...scope.env, ...env]), entry ? [`--entrypoint ${word(entry)}`] : [], args));
    build.open = true;

    return;
  }

  const local = uses.startsWith("./");
  const match = /^([\w.-]+\/[\w.-]+)((?:\/[^@]+)?)@(.+)$/.exec(uses);

  if (!local && !match) {
    throw new Unsupported(`cannot read the action "${uses}"`);
  }

  const builtin = !local && BUILTINS[`${match![1]}${match![2]}`.toLowerCase()];

  translator.checkout ||= local || (uses.startsWith("actions/checkout@") && [undefined, "", null, translator.root.repository].includes(given.get("repository") as string));

  if (builtin) {
    const filled: Inputs = new Map([...given].filter(([, value]) => value !== "" && value !== null));

    settle([`${builtin(filled, { ...translator.root, change: translator.notes.change })} || sy_rc=$?`]);

    return;
  }

  if (scope.depth >= MAX_DEPTH) {
    throw new Unsupported("the actions are nested too deep");
  }

  const source = local ? translator.root : { repository: match![1], ref: match![3] };
  const path = local ? uses.slice(2).replace(/\/+$/, "") : match![2].slice(1);
  const action = await loadAction(translator, step, local, source, path, given);
  const using = string(action.runs.using ?? "").toLowerCase();

  if (!local) {
    translator.sources.add(uses);
  }

  if (using === "composite") {
    await runComposite(step, action, local ? path : uses);
  } else if (/^node\d+$/.test(using)) {
    runJavascript(translator, step, action, Math.max(20, Number(using.slice(4))));
  } else if (using === "docker") {
    dockerAction(translator, step, action);
  } else {
    build.count++;
    throw new Unsupported(`actions that run with "${using}" are not supported`);
  }
}

async function loadAction(translator: Translator, step: Step, local: boolean, source: Source, path: string, given: Inputs): Promise<Action> {
  const { where, contexts, functions } = step;
  const metadata = await readAction(translator, source, path);
  const runs = record(metadata.runs);
  const values: Inputs = new Map();

  for (const [item, spec] of Object.entries(record(metadata.inputs))) {
    const value = given.get(item.toLowerCase()) ?? evaluated(record(spec).default, contexts, functions);

    values.set(item, value instanceof Dynamic ? value : string(value));
  }

  for (const item of given.keys()) {
    if (![...values.keys()].some((value) => value.toLowerCase() === item) && item !== "args" && item !== "entrypoint") {
      translator.notes.change(`${where}: the action has no input "${item}"`);
    }
  }

  const directory = local ? "" : `${source.repository}-${source.ref}`.replace(/[^\w.-]+/g, "-").slice(0, 70);
  const base = `${local ? '"$GITHUB_WORKSPACE"' : `"$sy_root"/a/${quote(directory)}`}${path ? `/${quote(path)}` : ""}`;
  const fetch = local ? ":" : `sy_action ${quote(source.repository)} ${quote(source.ref)} ${quote(directory)}`;
  const inner: Contexts = { ...contexts, inputs: lookup(values) };

  return { local, source, path, given, values, runs, metadata, directory, base, fetch, inner };
}
