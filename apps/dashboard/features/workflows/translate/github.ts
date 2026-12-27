import { parse } from "yaml";

import { BUILTINS, gitUrl, type Inputs } from "./builtins";
import { condition, evaluate, Lookup, template, truthy, unwrap, type Contexts, type Functions } from "./expression";
import { matrices } from "./matrix";
import { DEFAULTS, Names, Notes, toolLabels, type Entry, type Options, type Parameter, type Plan } from "./plan";
import { concat, Dynamic, IDENTIFIER, program, quote, string, Unsupported, variable, word, words, type Json, type Value } from "./shell";

type Doc = Record<string, any>;
type When = NonNullable<Entry[1]["when"]>;

interface Source {
  repository: string;
  ref: string;
}

interface Result {
  outcome: Value;
  conclusion: Value;
  outputs: Lookup;
}

interface Scope {
  id: string;
  label: string;
  inputs: Map<string, Value>;
  steps: Map<string, Result>;
  env: Map<string, Value>;
  action: Value;
  source: Source;
  defaults: { shell?: string; directory?: string };
  depth: number;
}

interface Build {
  contexts: Contexts;
  env: Map<string, Value>;
  open: boolean;
  image: boolean;
  windows: boolean;
  body: string[];
  posts: string[];
  scripts: string[];
  count: number;
  docker: boolean;
}

interface Group {
  key: string;
  stages: string[];
  outputs: (name: string) => Value;
}

interface Flow {
  source: Source;
  inputs: Map<string, Value>;
  prefix: string;
  label: string;
  needs: string[];
  when: When;
  groups: string[];
  depth: number;
}

const WORKFLOW_KEYS = ["name", "on", "env", "defaults", "jobs"];
const IGNORED_WORKFLOW_KEYS = ["permissions", "concurrency", "run-name"];
const JOB_KEYS = [
  "name", "needs", "if", "runs-on", "strategy", "env", "defaults", "steps", "timeout-minutes",
  "continue-on-error", "container", "services", "outputs", "uses", "with", "secrets",
];
const IGNORED_JOB_KEYS = ["permissions", "concurrency", "environment"];
const STEP_KEYS = ["id", "name", "if", "uses", "with", "run", "shell", "working-directory", "env", "continue-on-error"];
const STATUS = /\b(always|success|failure|cancelled)\s*\(/i;

const MAX_DEPTH = 8;
const MAX_JOBS = 256;

const many = (value: unknown): string[] => (value === undefined || value === null ? [] : [value].flat().map(String));

const key = (text: string) => text.replace(/\W/g, "_").toUpperCase();

const record = (value: unknown): Doc => (value && typeof value === "object" && !Array.isArray(value) ? (value as Doc) : {});

const flag = (value: Json) => value === true || string(value).toLowerCase() === "true";

const lookup = (values: Map<string, Value>) =>
  new Lookup((name) => [...values].find(([item]) => item.toLowerCase() === name.toLowerCase())?.[1] ?? null);

const results = (steps: Map<string, Result>) =>
  new Lookup((name) => {
    const found = steps.get(name);

    return found ? new Lookup((field) => (field === "outputs" ? found.outputs : field === "outcome" ? found.outcome : field === "conclusion" ? found.conclusion : null)) : null;
  });

const SKIPPED: Result = { outcome: "skipped", conclusion: "skipped", outputs: new Lookup(() => "") };

function known(value: Value, what: string): Json {
  if (value instanceof Dynamic) {
    throw new Unsupported(`${what} depends on a value that is known only while the job runs`);
  }

  return value;
}

const leaves = (value: Json): string[] => {
  if (Array.isArray(value)) {
    return value.flatMap(leaves);
  }

  return value && typeof value === "object" ? Object.values(value).flatMap(leaves) : [string(value)].filter(Boolean);
};

const evaluated = (value: unknown, contexts: Contexts, functions?: Functions): Value =>
  typeof value === "string" ? template(value, contexts, functions) : ((value ?? "") as Json);

const input = (name: string) => `INPUT_${name.replaceAll(" ", "_").toUpperCase()}=`;

class Translator {
  readonly notes = new Notes();
  readonly names = new Names();
  readonly stages: Entry[] = [];
  readonly sources = new Set<string>();
  checkout = false;
  readonly options: Options;
  readonly root: Source;
  readonly workflow: string;

  constructor(options: Options, workflow: string) {
    this.options = options;
    this.workflow = workflow;
    this.root = { repository: options.repository.trim(), ref: options.ref.trim() };
  }

  missing(name: string, reason: string) {
    this.notes.change(`"${name}" is empty: ${reason}`);

    return "";
  }

  github(inputs: Map<string, Value>, job: string): Lookup {
    const repository = this.root.repository.replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "");
    const [owner, name] = /^[\w.-]+\/[\w.-]+$/.test(repository) ? repository.split("/") : ["", ""];
    const { ref } = this.root;
    const full = !ref || ref.startsWith("refs/") || /^[\da-f]{40}$/.test(ref) ? ref : `refs/heads/${ref}`;

    const unknown = (path: string) => {
      this.notes.change(`"${path}" is empty: a run from this page has no event of GitHub`);

      return null;
    };

    const event = new Lookup((field) => {
      if (field === "inputs") {
        return lookup(inputs);
      }

      return field === "repository" ? { name, full_name: repository, owner: { login: owner } } : unknown(`github.event.${field}`);
    });

    const values: Record<string, () => Value | Lookup> = {
      event: () => event,
      event_name: () => "workflow_dispatch",
      repository: () => repository,
      repository_owner: () => owner,
      ref: () => full || this.missing("github.ref", "fill in the branch to give it a value"),
      ref_name: () => ref.replace(/^refs\/(heads|tags)\//, "") || this.missing("github.ref_name", "fill in the branch to give it a value"),
      ref_type: () => (ref.startsWith("refs/tags/") ? "tag" : "branch"),
      sha: () => variable("GITHUB_SHA"),
      workspace: () => variable("GITHUB_WORKSPACE"),
      run_id: () => variable("GITHUB_RUN_ID"),
      run_number: () => variable("GITHUB_RUN_NUMBER"),
      run_attempt: () => "1",
      job: () => job,
      workflow: () => this.workflow,
      actor: () => "synapse",
      triggering_actor: () => "synapse",
      server_url: () => "https://github.com",
      api_url: () => "https://api.github.com",
      graphql_url: () => "https://api.github.com/graphql",
      env: () => variable("GITHUB_ENV"),
      path: () => variable("GITHUB_PATH"),
      token: () => this.missing("github.token", "Synapse gives no token, so calls to the GitHub API are anonymous"),
    };

    return new Lookup((field) => values[field.toLowerCase()]?.() ?? unknown(`github.${field}`));
  }

  shared(inputs: Map<string, Value>, job: string): Contexts {
    return {
      github: this.github(inputs, job),
      inputs: lookup(inputs),
      secrets: new Lookup((name) => this.missing(`secrets.${name}`, "Synapse keeps no secrets")),
      vars: new Lookup((name) => this.missing(`vars.${name}`, "variables of the repository are not read")),
    };
  }

  async read(source: Source, path: string) {
    const repository = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)\.git$/.exec(gitUrl(source.repository))?.[1];

    if (!repository) {
      throw new Unsupported(source.repository ? `"${path}" can be read only from a repository on GitHub` : `fill in the repository to read "${path}"`);
    }

    const text = await this.options.read(repository, source.ref || "HEAD", path);

    return text?.replaceAll("\r\n", "\n") ?? null;
  }

  async action(source: Source, path: string) {
    for (const name of ["action.yml", "action.yaml"]) {
      const text = await this.read(source, path ? `${path}/${name}` : name);

      if (text !== null) {
        return record(parse(text));
      }
    }

    const place = `${source.repository}${path ? `/${path}` : ""}${source.ref ? `@${source.ref}` : ""}`;

    throw new Unsupported(`no action.yml in ${place}, or the repository is private`);
  }

  variables(values: unknown, contexts: Contexts, functions: Functions = {}) {
    const raw = typeof values === "string" ? record(known(template(values, contexts, functions), "the list of variables")) : record(values);

    return new Map<string, Value>(Object.entries(raw).map(([name, value]) => [name, evaluated(value, contexts, functions)]));
  }

  exports(values: Map<string, Value>, where: string) {
    return [...values].flatMap(([name, value]) => {
      if (IDENTIFIER.test(name)) {
        return [`export ${name}=${word(value)}`];
      }

      this.notes.change(`${where}: the variable "${name}" is left out, a shell cannot hold this name`);

      return [];
    });
  }

  check(value: Doc, allowed: string[], ignored: string[], where: string) {
    for (const name of Object.keys(value)) {
      if (name === "environment" && ignored.includes(name)) {
        this.notes.change(`${where}: the rules and secrets of its environment are not applied`);
      } else if (ignored.includes(name)) {
        this.notes.change(`"${name}" has no effect here`);
      } else if (!allowed.includes(name)) {
        this.notes.change(`${where}: the key "${name}" is not supported and has no effect`);
      }
    }
  }

  async steps(list: Doc[], scope: Scope, build: Build) {
    for (const [index, raw] of list.entries()) {
      const step = record(raw);
      const title = string(step.name ?? step.uses ?? string(step.run ?? "").trim().split("\n")[0]) || `step ${index + 1}`;
      const where = `${scope.label}, step "${title.slice(0, 80)}"`;
      const id = step.id ? `${scope.id}${string(step.id)}` : "";
      const start = build.body.length;

      if (step["timeout-minutes"] !== undefined) {
        this.notes.change("The time limit of a single step has no effect, the one of the job does");
      }

      this.check(step, [...STEP_KEYS, "timeout-minutes"], [], where);

      try {
        await this.step(step, id, title, where, scope, build);
      } catch (failure) {
        if (!(failure instanceof Unsupported)) {
          throw failure;
        }

        build.body.length = start;
        build.body.push(`sy_skip ${quote(`${title}: not supported`)} ${quote(id)}`);
        this.notes.gap(`${where}: ${failure.message}`);
        scope.steps.set(string(step.id ?? ""), SKIPPED);
      }
    }
  }

  async step(step: Doc, id: string, title: string, where: string, scope: Scope, build: Build) {
    const functions: Functions = {
      success: () => new Dynamic(`"$(sy_ok && echo true || echo false)"`, "sy_ok"),
      failure: () => new Dynamic(`"$(sy_ok && echo false || echo true)"`, "{ ! sy_ok; }"),
      always: () => true,
      cancelled: () => false,
    };

    const github = build.contexts.github as Lookup;

    const inherited = new Lookup((name) => {
      const inner = scope.env.get(name);

      if (inner !== undefined) {
        return inner;
      }

      return build.open && IDENTIFIER.test(name) ? variable(name) : (build.env.get(name) ?? null);
    });

    const outer: Contexts = {
      ...build.contexts,
      inputs: lookup(scope.inputs),
      steps: results(scope.steps),
      github: new Lookup((name) => {
        const own: Record<string, Value> = { action_path: scope.action, action_ref: scope.source.ref, action_repository: scope.source.repository };

        return own[name.toLowerCase()] ?? github.get(name);
      }),
      env: inherited,
    };

    const env = this.variables(step.env, outer, functions);
    const contexts: Contexts = { ...outer, env: new Lookup((name) => env.get(name) ?? inherited.get(name)) };

    const test = step.if === undefined ? true : evaluate(unwrap(string(step.if)) || "true", contexts, functions);
    const name = word(step.name ? template(string(step.name), contexts, functions) : title);
    const remember = (result: Result) => scope.steps.set(string(step.id ?? ""), result);

    if (!(test instanceof Dynamic) && !truthy(test)) {
      build.body.push(`sy_skip ${name} ${quote(id)}`);
      remember(SKIPPED);

      return;
    }

    const tests = [STATUS.test(string(step.if ?? "")) ? "" : "sy_ok", test instanceof Dynamic ? test.test : ""].filter(Boolean);
    const soft = flag(known(evaluated(step["continue-on-error"] ?? false, contexts, functions), "continue-on-error")) ? 1 : 0;
    const mark = (field: string) => new Dynamic(`"$(sy_get ${quote(id)} .${field})"`);

    const ran: Result = {
      outcome: mark("outcome"),
      conclusion: mark("conclusion"),
      outputs: new Lookup((output) => new Dynamic(`"$(sy_get ${quote(id)} ${quote(output)})"`)),
    };

    const wrap = (lines: string[]) =>
      build.body.push(`if ${tests.join(" && ") || "true"}; then`, `sy_begin ${name}`, ...lines, "else", `sy_skip ${name} ${quote(id)}`, "fi");

    const settle = (lines: string[]) => {
      wrap(["sy_rc=0", ...lines, `sy_end "$sy_rc" ${quote(id)} ${soft}`]);
      remember(ran);
    };

    const exported = this.exports(new Map([...scope.env, ...env]), where);

    if (step.run !== undefined) {
      const command = this.run(step, scope, build, contexts, functions);

      settle([`printf '%s\\n' ${command.script} > "$RUNNER_TEMP/${command.file}"`, "(", ...exported, `cd ${command.directory} && ${command.line}`, ") || sy_rc=$?"]);

      build.open ||= build.scripts.at(-1)!.includes("GITHUB_ENV");

      return;
    }

    if (!step.uses) {
      throw new Unsupported('it has neither "run" nor "uses"');
    }

    const uses = string(step.uses);
    const given: Inputs = new Map([...this.variables(step.with, contexts, functions)].map(([item, value]) => [item.toLowerCase(), value]));

    if (uses.startsWith("docker://")) {
      const entry = given.get("entrypoint");
      const args = words(string(known(given.get("args") ?? "", "args"))).map(quote);

      settle(this.docker(build, uses.slice(9), new Map([...scope.env, ...env]), entry ? [`--entrypoint ${word(entry)}`] : [], args));
      build.open = true;

      return;
    }

    const local = uses.startsWith("./");
    const match = /^([\w.-]+\/[\w.-]+)((?:\/[^@]+)?)@(.+)$/.exec(uses);

    if (!local && !match) {
      throw new Unsupported(`cannot read the action "${uses}"`);
    }

    const builtin = !local && BUILTINS[`${match![1]}${match![2]}`.toLowerCase()];

    this.checkout ||= local || (uses.startsWith("actions/checkout@") && [undefined, "", null, this.root.repository].includes(given.get("repository") as string));

    if (builtin) {
      const filled: Inputs = new Map([...given].filter(([, value]) => value !== "" && value !== null));

      settle([`${builtin(filled, { ...this.root, change: this.notes.change })} || sy_rc=$?`]);

      return;
    }

    if (scope.depth >= MAX_DEPTH) {
      throw new Unsupported("the actions are nested too deep");
    }

    const path = local ? uses.slice(2).replace(/\/+$/, "") : match![2].slice(1);
    const metadata = await this.action(local ? this.root : { repository: match![1], ref: match![3] }, path);
    const runs = record(metadata.runs);
    const using = string(runs.using ?? "").toLowerCase();
    const values: Inputs = new Map();

    for (const [item, spec] of Object.entries(record(metadata.inputs))) {
      const value = given.get(item.toLowerCase()) ?? evaluated(record(spec).default, contexts, functions);

      values.set(item, value instanceof Dynamic ? value : string(value));
    }

    for (const item of given.keys()) {
      if (![...values.keys()].some((value) => value.toLowerCase() === item) && item !== "args" && item !== "entrypoint") {
        this.notes.change(`${where}: the action has no input "${item}"`);
      }
    }

    const directory = local ? "" : `${match![1]}-${match![3]}`.replace(/[^\w.-]+/g, "-").slice(0, 70);
    const base = `${local ? '"$GITHUB_WORKSPACE"' : `"$sy_root"/a/${quote(directory)}`}${path ? `/${quote(path)}` : ""}`;
    const fetch = local ? ":" : `sy_action ${quote(match![1])} ${quote(match![3])} ${quote(directory)}`;
    const inner: Contexts = { ...contexts, inputs: lookup(values) };

    if (!local) {
      this.sources.add(uses);
    }

    if (using === "composite") {
      const nested: Scope = {
        id: `${scope.id}${string(step.id ?? `n${++build.count}`)}.`,
        label: `${scope.label}, ${local ? path : uses}`,
        inputs: values,
        steps: new Map(),
        env: new Map([...scope.env, ...env]),
        action: new Dynamic(base),
        source: local ? scope.source : { repository: match![1], ref: match![3] },
        defaults: {},
        depth: scope.depth + 1,
      };

      const start = build.body.length;

      await this.steps(runs.steps ?? [], nested, build);

      const lines = build.body.splice(start);
      const files = !local && /action_path/i.test(JSON.stringify(runs));
      const outputs = new Map(Object.entries(record(metadata.outputs)).map(([item, spec]) => [item.toLowerCase(), string(record(spec).value ?? "")]));

      wrap(["sy_enter", ...(files ? [`${fetch} || sy_code=1`] : []), `export GITHUB_ACTION_PATH=${base}`, ...lines, `sy_leave ${quote(id)} ${soft}`]);

      remember({
        ...ran,
        outputs: new Lookup((item) => template(outputs.get(item.toLowerCase()) ?? "", { ...inner, steps: results(nested.steps) }, functions)),
      });

      return;
    }

    const number = ++build.count;
    const args = given.get("args");
    const settings = [...values, ...(args !== undefined && !values.has("args") ? [["args", args] as const] : [])].map(([item, value]) => `${quote(input(item))}${word(value)}`);

    if (/^node\d+$/.test(using)) {
      const version = Math.max(20, Number(using.slice(4)));

      const call = (file: unknown) => [
        "(",
        ...exported,
        `export GITHUB_ACTION_PATH=${base}`,
        `cd "$GITHUB_WORKSPACE" && sy_javascript ${number} ${base}/${quote(string(file as Json).replace(/^\.\//, ""))} ${settings.join(" ")}`,
        ")",
        "sy_rc=$?",
      ];

      const lines = [`{ ${fetch} && sy_runtime ${version}; } || sy_rc=$?`];

      for (const file of [runs.pre, runs.main].filter(Boolean)) {
        lines.push('if [ "$sy_rc" = 0 ]; then', ...call(file), `sy_state ${number}`, "fi");
      }

      this.sources.add(`Node.js ${version}, from nodejs.org`);
      settle(lines);
      build.open = true;

      if (runs.post) {
        const post = runs["post-if"] ? evaluate(unwrap(string(runs["post-if"])), inner, functions) : true;

        build.posts.unshift(
          `if [ -d "$sy_root/p/${number}" ] && ${condition(post)}; then`,
          `sy_begin ${quote(`Post ${title}`)}`,
          ...call(runs.post),
          'sy_end "$sy_rc" "" 0',
          "fi",
        );
      }

      return;
    }

    if (using === "docker") {
      const image = string(runs.image ?? "");
      const remote = image.startsWith("docker://");
      const file = image.replace(/^\.\//, "");
      const tag = `synapse-action-${directory.toLowerCase() || "local"}-${number}`.replace(/[^a-z0-9-]+/g, "-");
      const entry = given.get("entrypoint") ?? runs.entrypoint;
      const line = args === undefined ? many(runs.args).map((item) => word(template(item, inner, functions))) : words(string(known(args, "args"))).map(quote);
      const options = [...settings.map((item) => `-e ${item}`), ...(entry ? [`--entrypoint ${word(entry)}`] : [])];
      const own = this.variables(runs.env, inner, functions);
      const context = file.includes("/") ? `${base}/${quote(file.slice(0, file.lastIndexOf("/")))}` : base;

      settle([
        `${fetch} || sy_rc=$?`,
        ...(remote ? [] : [`[ "$sy_rc" != 0 ] || docker build -q -t ${tag} -f ${base}/${quote(file)} ${context} || sy_rc=$?`]),
        ...this.docker(build, remote ? image.slice(9) : tag, new Map([...scope.env, ...env, ...own]), options, line, remote),
      ]);

      build.open = true;

      return;
    }

    throw new Unsupported(`actions that run with "${using}" are not supported`);
  }

  docker(build: Build, image: string, env: Map<string, Value>, options: string[], args: string[], download = true) {
    if (build.image) {
      throw new Unsupported("an action that runs in Docker cannot start inside a job with a container");
    }

    build.docker = true;

    if (download) {
      this.sources.add(`the container image ${image}`);
    }

    const files = ["env", "path", "output", "state"].map((name) => `-e GITHUB_${name.toUpperCase()}=/github/file_commands/${name}`);
    const variables = [...env].map(([name, value]) => `-e ${quote(`${name}=`)}${word(value)}`);

    const passed = [
      "CI", "GITHUB_ACTIONS", "GITHUB_REPOSITORY", "GITHUB_REPOSITORY_OWNER", "GITHUB_REF", "GITHUB_REF_NAME", "GITHUB_SHA",
      "GITHUB_EVENT_NAME", "GITHUB_SERVER_URL", "GITHUB_API_URL", "GITHUB_RUN_ID", "GITHUB_JOB", "GITHUB_WORKFLOW",
      "GITHUB_WORKSPACE=/github/workspace", "GITHUB_STEP_SUMMARY=/github/file_commands/summary",
      "GITHUB_EVENT_PATH=/github/file_commands/event", "RUNNER_TEMP=/github/runner_temp", "RUNNER_OS=Linux",
    ].map((name) => `-e ${name}`);

    return ['if [ "$sy_rc" = 0 ]; then', `( sy_docker ${[...passed, ...files, ...variables, ...options, quote(image), ...args].join(" ")} ) || sy_rc=$?`, "fi"];
  }

  run(step: Doc, scope: Scope, build: Build, contexts: Contexts, functions: Functions) {
    const text = string(step.run).replaceAll("\r\n", "\n");
    const script = template(text, contexts, functions);
    const shell = string(known(evaluated(step.shell ?? scope.defaults.shell, contexts, functions), "the shell")) || (build.windows ? "pwsh" : "");
    const directory = evaluated(step["working-directory"] ?? scope.defaults.directory, contexts, functions);

    build.scripts.push(typeof script === "string" ? script : text);

    const place = directory instanceof Dynamic ? "" : string(directory);
    const inside = `"$GITHUB_WORKSPACE"${place ? `/${quote(place)}` : ""}`;
    const target = directory instanceof Dynamic ? directory.word : /^(\/|[A-Za-z]:)/.test(place) ? quote(place) : inside;
    const make = (file: string, line: string, body: Value = script) => ({ file, directory: target, line: `${line}`, script: word(body) });

    switch (shell) {
      case "":
        return make("step.sh", 'sy_bash "$RUNNER_TEMP/step.sh" plain');
      case "bash":
        return make("step.sh", 'sy_bash "$RUNNER_TEMP/step.sh" strict');
      case "sh":
        return make("step.sh", 'exec sh -e "$RUNNER_TEMP/step.sh"');
      case "python":
        return make("step.py", 'exec python "$RUNNER_TEMP/step.py"');
      case "cmd":
        return make("step", 'sy_cmd "$RUNNER_TEMP/step"', concat(["@echo off\n", script]));
      case "pwsh":
      case "powershell":
        return make(
          "step.ps1",
          'sy_powershell "$RUNNER_TEMP/step.ps1"',
          concat(["$ErrorActionPreference = 'stop'\n", script, "\nif ((Test-Path -LiteralPath variable:\\LASTEXITCODE)) { exit $LASTEXITCODE }"]),
        );
    }

    if (!shell.includes("{0}")) {
      throw new Unsupported(`the shell "${shell}" is not supported`);
    }

    return make("step.sh", shell.replaceAll("{0}", '"$RUNNER_TEMP/step.sh"'));
  }

  labels(value: Json, where: string) {
    const names = value && typeof value === "object" && !Array.isArray(value) ? value.labels : value;
    const labels = new Set<string>();

    for (const raw of many(names)) {
      const name = raw.toLowerCase();

      if (name === "self-hosted" || !name) {
        continue;
      }

      if (/^(x64|x86|arm|arm64)$/.test(name)) {
        this.notes.change(`${where}: the processor "${raw}" is not checked, any processor is accepted`);
      } else if (/^ubuntu(-|$)/.test(name)) {
        this.notes.change(`"${raw}" is any node that runs commands. The tools preinstalled on GitHub are not there: a step uses what the node has`);
      } else if (/^windows(-|$)/.test(name)) {
        labels.add("windows");
      } else if (/^macos(-|$)/.test(name)) {
        labels.add("macos");
      } else {
        labels.add(name === "linux" ? name : raw);
      }
    }

    return labels;
  }

  when(text: unknown, contexts: Contexts, needs: string[]): { when: When; test: string } {
    if (text === undefined) {
      return { when: "success", test: "" };
    }

    const source = unwrap(string(text as Json)) || "true";
    const status = STATUS.test(source);

    const outcome = (success: boolean): Value =>
      status || success ? evaluate(source, contexts, { success: () => success, failure: () => !success, always: () => true, cancelled: () => false }) : false;

    const good = outcome(true);
    const bad = needs.length ? outcome(false) : false;
    const possible = (value: Value) => value instanceof Dynamic || truthy(value);
    const when = possible(good) ? (possible(bad) ? "always" : "success") : possible(bad) ? "failure" : "never";

    if (!(good instanceof Dynamic) && !(bad instanceof Dynamic)) {
      return { when, test: "" };
    }

    return { when, test: `if [ "\${SYNAPSE_NEEDS-success}" = success ]; then ${condition(good)}; else ${condition(bad)}; fi` };
  }

  async jobs(doc: Doc, flow: Flow): Promise<Map<string, Group>> {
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
        groups.set(id, await this.job(id, record(jobs[id]), doc, flow, groups));
        waiting.delete(id);
      }
    }

    return groups;
  }

  idle(name: string, label: string, summary: string, needs: string[], groups: string[]) {
    this.stages.push([name, { ...DEFAULTS, command: "true", needs, runsOn: [], image: "", timeoutSecs: 60, when: "never", label, summary, groups }]);
  }

  async job(id: string, job: Doc, doc: Doc, flow: Flow, done: Map<string, Group>): Promise<Group> {
    const where = `Job "${flow.label}${id}"`;
    const group: Group = { key: key(`${flow.prefix}${id}`), stages: [], outputs: () => "" };
    const direct = many(job.needs);
    const needs = direct.length ? direct.flatMap((need) => done.get(need)!.stages) : flow.needs;
    const strategy = record(job.strategy);

    this.check(job, JOB_KEYS, IGNORED_JOB_KEYS, where);

    const contexts: Contexts = {
      ...this.shared(flow.inputs, id),
      needs: new Lookup((need) => {
        const found = direct.includes(need) ? done.get(need) : undefined;

        return found ? new Lookup((field) => (field === "result" ? variable(`SYNAPSE_RESULT_${found.key}`) : field === "outputs" ? new Lookup(found.outputs) : null)) : null;
      }),
    };

    const attempt = async (label: string, action: () => Promise<void> | void) => {
      try {
        await action();
      } catch (failure) {
        if (!(failure instanceof Unsupported)) {
          throw failure;
        }

        const stage = this.names.next(`${flow.prefix}${id}`);

        this.notes.gap(`Job "${label}": ${failure.message}`);
        this.idle(stage, label, "Not supported", needs, [...flow.groups, group.key]);
        group.stages.push(stage);
      }
    };

    let rows: Record<string, Json>[] = [];

    await attempt(`${flow.label}${id}`, () => {
      const resolve = (value: unknown): Json => {
        if (Array.isArray(value)) {
          return value.map(resolve);
        }

        if (value && typeof value === "object") {
          return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, resolve(item)]));
        }

        return value === null ? null : known(evaluated(value, contexts), "the matrix");
      };

      rows = strategy.matrix === undefined ? [{}] : matrices(resolve(strategy.matrix));
    });

    if (this.stages.length + rows.length > MAX_JOBS) {
      throw new Error(`the workflow makes more than ${MAX_JOBS} jobs`);
    }

    if (rows.length > 1 && strategy["fail-fast"] !== false) {
      this.notes.change("When one job of a matrix fails, the others keep running");
    }

    if (strategy["max-parallel"] !== undefined) {
      this.notes.change(`${where}: "max-parallel" has no effect`);
    }

    for (const [index, matrix] of rows.entries()) {
      const parts = strategy.matrix === undefined ? [] : leaves(matrix);
      const label = `${flow.label}${id}${parts.length ? ` (${parts.join(", ")})` : ""}`;
      const local: Contexts = { ...contexts, matrix, strategy: { "job-index": index, "job-total": rows.length, "fail-fast": strategy["fail-fast"] !== false } };

      await attempt(label, () =>
        job.uses ? this.reuse(job, id, parts.join("-"), label, local, flow, group, needs) : this.build(job, id, parts.join("-"), label, doc, local, flow, group, needs),
      );
    }

    return group;
  }

  async reuse(job: Doc, id: string, suffix: string, label: string, contexts: Contexts, flow: Flow, group: Group, needs: string[]) {
    const uses = string(job.uses);
    const local = uses.startsWith("./");
    const match = /^([\w.-]+\/[\w.-]+)\/(.+)@(.+)$/.exec(uses);

    if (!local && !match) {
      throw new Unsupported(`cannot read the reusable workflow "${uses}"`);
    }

    if (flow.depth >= MAX_DEPTH) {
      throw new Unsupported("the reusable workflows are nested too deep");
    }

    const { when, test } = this.when(job.if, contexts, needs);

    if (test) {
      throw new Unsupported("its condition depends on a value that is known only while the jobs run");
    }

    if (when === "never" || flow.when === "never") {
      const stage = this.names.next(`${flow.prefix}${id}${suffix ? `-${suffix}` : ""}`);

      this.idle(stage, label, "Its condition is false", needs, [...flow.groups, group.key]);
      group.stages.push(stage);

      return;
    }

    this.checkout ||= local;

    const source = local ? flow.source : { repository: match![1], ref: match![3] };
    const text = await this.read(source, local ? uses.slice(2) : match![2]);

    if (text === null) {
      throw new Unsupported(`cannot read ${uses}: the file does not exist or the repository is private`);
    }

    const doc = record(parse(text));
    const spec = record(record(doc.on).workflow_call);
    const given = this.variables(job.with, contexts);

    const inputs = new Map<string, Value>(
      Object.entries(record(spec.inputs)).map(([name, value]) => [name, given.get(name) ?? evaluated(record(value).default ?? (record(value).type === "boolean" ? false : ""), contexts)]),
    );

    if (!local) {
      this.sources.add(uses);
    }

    const inner = await this.jobs(doc, {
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

  runner(labels: Set<string>, image: boolean) {
    const os = image || labels.has("linux") ? "Linux" : labels.has("windows") ? "Windows" : labels.has("macos") ? "macOS" : variable("RUNNER_OS");

    const values: Record<string, Value> = {
      os,
      arch: variable("RUNNER_ARCH"),
      temp: variable("RUNNER_TEMP"),
      tool_cache: variable("RUNNER_TOOL_CACHE"),
      name: "synapse",
      environment: "self-hosted",
    };

    return new Lookup((field) => values[field.toLowerCase()] ?? null);
  }

  status() {
    const service = (name: string) =>
      new Lookup((field) => {
        if (field === "ports") {
          return new Lookup((port) => new Dynamic(`"$(sy_port ${quote(name)} ${quote(port)})"`));
        }

        return field === "id" ? new Dynamic(`"$sy_run"-${quote(name)}`) : null;
      });

    return new Lookup((field) => {
      if (field === "status") {
        return new Dynamic('"$(sy_ok && echo success || echo failure)"');
      }

      if (field === "services") {
        return new Lookup(service);
      }

      throw new Unsupported(`"job.${field}" is not supported`);
    });
  }

  service(name: string, raw: unknown, contexts: Contexts) {
    const spec = record(raw);
    const image = string(known(evaluated(spec.image, contexts), "the image of a service"));

    if (!image) {
      return [];
    }

    const list = (value: unknown, option: string) => many(value).map((item) => `${option} ${word(template(item, contexts))}`);

    const args = [
      ...list(spec.ports, "-p"),
      ...list(spec.volumes, "-v"),
      ...[...this.variables(spec.env, contexts)].map(([item, value]) => `-e ${quote(`${item}=`)}${word(value)}`),
      ...words(string(known(evaluated(spec.options, contexts), "the options of a service"))).map(quote),
      quote(image),
    ];

    this.sources.add(`the container image ${image}`);

    return [`sy_service ${quote(name)} ${args.join(" ")} || sy_code=1`];
  }

  start(id: string, flow: Flow, contexts: Contexts, where: string) {
    const github = contexts.github as Lookup;
    const get = (name: string) => github.get(name) as Value;
    const { ref } = this.root;

    const fixed = new Map<string, Value>([
      ["CI", "true"],
      ["GITHUB_ACTIONS", "true"],
      ["GITHUB_WORKFLOW", this.workflow],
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
      ...this.exports(fixed, where),
      "export GITHUB_RUN_ID=${SYNAPSE_RUN-0} GITHUB_RUN_NUMBER=${SYNAPSE_RUN-0} GITHUB_EVENT_PATH=$sy_root/f/event",
      `printf '%s\\n' ${quote(JSON.stringify(event))} > "$GITHUB_EVENT_PATH"`,
    ];
  }

  async build(job: Doc, id: string, suffix: string, label: string, doc: Doc, contexts: Contexts, flow: Flow, group: Group, needs: string[]) {
    const where = `Job "${flow.label}${id}"`;
    const { when: own, test } = this.when(job.if, contexts, needs);
    const when: When = flow.when === "never" ? "never" : !many(job.needs).length && own === "success" ? flow.when : own;
    const stage = this.names.next(`${flow.prefix}${id}${suffix ? `-${suffix}` : ""}`);
    const groups = [...flow.groups, group.key];

    group.outputs = (output) => new Dynamic(`"$(sy_text "\${SYNAPSE_OUTPUT_${group.key}_${key(output)}-}")"`);

    if (when === "never") {
      this.idle(stage, label, "Its condition is false", needs, groups);
      group.stages.push(stage);

      return;
    }

    const place = job["runs-on"];
    const wanted = Array.isArray(place) ? place.map((item) => known(evaluated(item, contexts), "runs-on")) : known(evaluated(place, contexts), "runs-on");
    const labels = this.labels(wanted, where);
    const container = typeof job.container === "object" ? record(job.container) : { image: job.container };
    const image = string(known(evaluated(container.image, contexts), "the container image"));
    const services = Object.entries(record(job.services));

    for (const option of ["credentials", "ports", "volumes", "options"]) {
      if (container[option] !== undefined) {
        this.notes.change(`${where}: "container.${option}" has no effect`);
      }
    }

    if (image) {
      labels.clear();
      this.sources.add(`the container image ${image}`);
    }

    if (image && services.length) {
      throw new Unsupported("services beside a job that runs in a container are not supported");
    }

    const env = new Map<string, Value>();
    const inside: Contexts = { ...contexts, env: lookup(env), runner: this.runner(labels, !!image), job: this.status() };

    for (const values of [doc.env, container.env, job.env]) {
      this.variables(values, inside).forEach((value, name) => env.set(name, value));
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
        ...this.start(id, flow, contexts, where),
        ...(test ? [`{ ${test}; } || { echo 'The condition of the job is false'; echo '::synapse-skipped::'; exit 0; }`] : []),
        ...this.exports(env, where),
        `sy_names=${quote([...env.keys()].filter((name) => IDENTIFIER.test(name)).join(" "))}`,
        ...services.flatMap(([name, raw]) => this.service(name, raw, inside)),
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
      defaults: { shell: defaults.shell, directory: defaults["working-directory"] },
      depth: 0,
    };

    await this.steps(list, scope, build);

    const finish = Object.entries(record(job.outputs)).map(([name, value]) => `sy_publish ${key(name)} ${word(evaluated(value, { ...inside, steps: results(scope.steps) }))}`);

    if (!image && !build.windows) {
      toolLabels(build.scripts, where, this.notes).forEach((name) => labels.add(name));
    }

    if (build.docker) {
      labels.add("docker");
    }

    const minutes = Number(known(evaluated(job["timeout-minutes"] ?? 360, contexts), "timeout-minutes"));
    const values = suffix ? label.slice(`${flow.label}${id}`.length) : "";
    const title = typeof job.name === "string" ? template(job.name, inside) : label;
    const repository = string((contexts.github as Lookup).get("repository") as Json);

    group.stages.push(stage);

    this.stages.push([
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
}

function parameters(doc: Doc): Parameter[] {
  const triggers = record(doc.on);
  const inputs = record(record(triggers.workflow_dispatch ?? triggers.workflow_call).inputs);

  return Object.entries(inputs).map(([name, raw]) => {
    const spec = record(raw);
    const type = spec.type === "boolean" || spec.type === "choice" ? spec.type : "string";

    return {
      name,
      description: string(spec.description ?? ""),
      type,
      options: many(spec.options),
      value: string(spec.default ?? (type === "boolean" ? false : type === "choice" ? (spec.options?.[0] ?? "") : "")),
      required: spec.required === true,
    };
  });
}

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

  translator.check(doc, WORKFLOW_KEYS, IGNORED_WORKFLOW_KEYS, "The workflow");

  await translator.jobs(doc, { source: translator.root, inputs, prefix: "", label: "", needs: [], when: "success", groups: [], depth: 0 });

  const uses = (name: string) => translator.stages.some(([, stage]) => stage.command.includes(`${name}() {`));

  if (uses("sy_setup_python")) {
    translator.sources.add("uv and Python, from github.com/astral-sh");
  }

  if (uses("sy_setup_node")) {
    translator.sources.add("Node.js, from nodejs.org");
  }

  return { stages: translator.stages, notes: translator.notes.list(), parameters: fields, sources: [...translator.sources].sort(), checkout: translator.checkout || USES_CODE.test(text) };
}
