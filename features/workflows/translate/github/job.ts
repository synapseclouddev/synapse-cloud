import { Lookup, template, type Contexts } from "../expression";
import { DEFAULTS, toolLabels } from "../plan";
import { containerImage } from "../script";
import { Dynamic, IDENTIFIER, program, quote, string, Unsupported, word, type Json, type Value } from "../shell";
import { gate } from "./condition";
import { runnerLabels, serviceLines } from "./container";
import { jobStatus, runnerContext } from "./contexts";
import { runSteps } from "./steps";
import { idle, type Translator } from "./translator";
import type { Build, Doc, Flow, Group, Scope, When } from "./types";
import { evaluated, flag, key, known, lookup, many, record, results, text } from "./values";
import { exportNamed, variables } from "./variables";

export async function buildJob(translator: Translator, job: Doc, id: string, suffix: string, label: string, doc: Doc, contexts: Contexts, flow: Flow, group: Group, needs: string[]) {
  const where = `Job "${flow.label}${id}"`;
  const { when: own, test } = gate(job.if, contexts, needs);
  const when: When = flow.when === "never" ? "never" : !many(job.needs).length && own === "success" ? flow.when : own;
  const stage = translator.names.next(`${flow.prefix}${id}${suffix ? `-${suffix}` : ""}`);
  const groups = [...flow.groups, group.key];

  group.outputs = (output) => new Dynamic(`"$(sy_text "\${SYNAPSE_OUTPUT_${group.key}_${key(output)}-}")"`);

  if (when === "never") {
    idle(translator, stage, label, "Its condition is false", needs, groups);
    group.stages.push(stage);

    return;
  }

  const place = job["runs-on"];
  const wanted = Array.isArray(place) ? place.map((item) => known(evaluated(item, contexts), "runs-on")) : known(evaluated(place, contexts), "runs-on");
  const labels = runnerLabels(translator, wanted, where);
  const container = typeof job.container === "object" ? record(job.container) : { image: job.container };
  const image = string(known(evaluated(container.image, contexts), "the container image"));
  const services = Object.entries(record(job.services));

  for (const option of ["credentials", "ports", "volumes", "options"]) {
    if (container[option] !== undefined) {
      translator.notes.change(`${where}: "container.${option}" has no effect`);
    }
  }

  if (image) {
    labels.clear();
    translator.sources.add(containerImage(image));
  }

  if (image && services.length) {
    throw new Unsupported("services beside a job that runs in a container are not supported");
  }

  const env = new Map<string, Value>();
  const inside: Contexts = { ...contexts, env: lookup(env), runner: runnerContext(labels, !!image), job: jobStatus() };

  for (const values of [doc.env, container.env, job.env]) {
    variables(values, inside).forEach((value, name) => env.set(name, value));
  }

  const list = (job.steps ?? []) as Doc[];

  if (!list.length) {
    throw new Unsupported("it has no steps");
  }

  const build: Build = {
    contexts: inside,
    env,
    open: false,
    image: !!image,
    windows: labels.has("windows"),
    body: [
      ...preamble(translator, id, flow, contexts, where),
      ...(test ? [`{ ${test}; } || { echo 'The condition of the job is false'; echo '::synapse-skipped::'; exit 0; }`] : []),
      ...exportNamed(translator, env, where),
      `sy_names=${quote([...env.keys()].filter((name) => IDENTIFIER.test(name)).join(" "))}`,
      ...services.flatMap(([name, raw]) => serviceLines(translator, name, raw, inside)),
    ],
    posts: [],
    scripts: [],
    count: 0,
    docker: services.length > 0,
  };

  const defaults = { ...record(record(doc.defaults).run), ...record(record(job.defaults).run) };

  const scope: Scope = {
    id: "",
    label: `Job "${flow.label}${id}"`,
    inputs: flow.inputs,
    steps: new Map(),
    env: new Map(),
    action: "",
    source: { repository: "", ref: "" },
    defaults: { shell: text(defaults.shell), directory: text(defaults["working-directory"]) },
    depth: 0,
  };

  await runSteps(translator, list, scope, build);

  const finish = Object.entries(record(job.outputs)).map(([name, value]) => `sy_publish ${key(name)} ${word(evaluated(value, { ...inside, steps: results(scope.steps) }))}`);

  if (!image && !build.windows) {
    toolLabels(build.scripts, where, translator.notes).forEach((name) => labels.add(name));
  }

  if (build.docker) {
    labels.add("docker");
  }

  const minutes = Number(known(evaluated(job["timeout-minutes"] ?? 360, contexts), "timeout-minutes"));
  const values = suffix ? label.slice(`${flow.label}${id}`.length) : "";
  const title = typeof job.name === "string" ? template(job.name, inside) : label;
  const repository = string((contexts.github as Lookup).get("repository") as Json);

  group.stages.push(stage);

  translator.stages.push([
    stage,
    {
      ...DEFAULTS,
      command: program({ directory: /^[\w.-]+\/([\w.-]+)$/.exec(repository)?.[1] ?? "work", image: !!image, body: [...build.body, ...build.posts], finish }),
      needs,
      runsOn: [...labels],
      image,
      timeoutSecs: Math.round((minutes > 0 ? minutes : 360) * 60),
      when,
      optional: flag(known(evaluated(job["continue-on-error"] ?? false, contexts), "continue-on-error")),
      label: title instanceof Dynamic || typeof job.name !== "string" ? label : `${flow.label}${string(title)}${job.name.includes("matrix.") ? "" : values}`,
      summary: `${list.length} ${list.length === 1 ? "step" : "steps"}`,
      groups,
      reports: finish.length > 0 || !!test,
    },
  ]);
}

export function preamble(translator: Translator, id: string, flow: Flow, contexts: Contexts, where: string) {
  const github = contexts.github as Lookup;
  const get = (name: string) => github.get(name) as Value;
  const { ref } = translator.root;

  const fixed = new Map<string, Value>([
    ["CI", "true"],
    ["GITHUB_ACTIONS", "true"],
    ["GITHUB_WORKFLOW", translator.workflow],
    ["GITHUB_JOB", id],
    ["GITHUB_REPOSITORY", get("repository")],
    ["GITHUB_REPOSITORY_OWNER", get("repository_owner")],
    ["GITHUB_REF", ref && get("ref")],
    ["GITHUB_REF_NAME", ref && get("ref_name")],
    ["GITHUB_REF_TYPE", get("ref_type")],
    ["GITHUB_EVENT_NAME", "workflow_dispatch"],
    ["GITHUB_ACTOR", "synapse"],
    ["GITHUB_RUN_ATTEMPT", "1"],
    ["GITHUB_SERVER_URL", "https://github.com"],
    ["GITHUB_API_URL", "https://api.github.com"],
    ["GITHUB_GRAPHQL_URL", "https://api.github.com/graphql"],
    ["GITHUB_SHA", ""],
    ["RUNNER_NAME", "synapse"],
    ["RUNNER_ENVIRONMENT", "self-hosted"],
  ]);

  const inputs = Object.fromEntries([...flow.inputs].filter(([, value]) => !(value instanceof Dynamic)));
  const event = { inputs, repository: (github.get("event") as Lookup).get("repository") as Json };

  return [
    ...exportNamed(translator, fixed, where),
    "export GITHUB_RUN_ID=${SYNAPSE_RUN-0} GITHUB_RUN_NUMBER=${SYNAPSE_RUN-0} GITHUB_EVENT_PATH=$sy_root/f/event",
    `printf '%s\\n' ${quote(JSON.stringify(event))} > "$GITHUB_EVENT_PATH"`,
  ];
}
