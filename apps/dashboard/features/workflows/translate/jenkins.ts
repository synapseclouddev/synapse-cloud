import { gitUrl } from "./builtins";
import { condition } from "./expression";
import { literal, parseGroovy, Unreadable, type Argument, type Call, type Expression, type Statement } from "./groovy";
import { matrices } from "./matrix";
import { DEFAULTS, Names, Notes, toolLabels, type Entry, type Options, type Parameter, type Plan } from "./plan";
import { concat, Dynamic, IDENTIFIER, program, quote, string, Unsupported, variable, word, type Json, type Value } from "./shell";

type When = NonNullable<Entry[1]["when"]>;

interface Agent {
  labels: string[];
  image: string;
}

interface Job {
  name: string;
  label: string;
  agent: Agent;
  needs: string[];
  when: When;
  env: Map<string, Value>;
  body: string[];
  scripts: string[];
  windows: boolean;
  stages: number;
}

interface Workspace {
  agent: Agent | null;
  job: Job | null;
  used: boolean;
}

interface Context {
  env: Map<string, Value>;
  local: Map<string, Value>;
  names: Map<string, Value>;
  directory: string;
  where: string;
}

interface Stage {
  name: string;
  title: string;
  sections: Map<string, Call>;
}

const RUNTIME = new Set(["WORKSPACE", "BUILD_NUMBER", "BUILD_ID", "BUILD_TAG", "BRANCH_NAME", "GIT_BRANCH", "GIT_COMMIT", "GIT_URL", "JOB_NAME", "NODE_NAME", "STAGE_NAME", "PATH", "HOME"]);
const PIPELINE = new Set(["agent", "stages", "environment", "options", "parameters", "triggers", "tools", "post", "libraries"]);
const STAGE = new Set(["agent", "stages", "steps", "parallel", "matrix", "environment", "options", "tools", "post", "when", "input", "failFast"]);
const POST = ["always", "success", "failure", "unsuccessful", "cleanup"];
const WRAPPERS = new Set(["script", "timestamps", "ansiColor", "timeout", "wrap", "lock"]);
const MINUTES: Record<string, number> = { SECONDS: 1 / 60, MINUTES: 1, HOURS: 60, DAYS: 1440 };

const calls = (block: Statement[] | undefined) => (block ?? []).filter((item): item is Call => item.kind === "call");

const argument = (args: Argument[], name: string, position = 0) => args.find((item) => item.name === name)?.value ?? (position >= 0 ? args.filter((item) => !item.name)[position]?.value : undefined);

const join = (base: string, path: string) => (/^(\/|[A-Za-z]:)/.test(path) ? path : base ? `${base}/${path}` : path);

class Translator {
  readonly notes = new Notes();
  readonly names = new Names();
  readonly stages: Entry[] = [];
  readonly sources = new Set<string>();
  readonly jobs: Job[] = [];
  readonly options: Options;
  readonly globals = new Map<string, Value>();
  readonly parameters: Parameter[] = [];
  readonly params = new Map<string, Value>();
  checkout = true;
  code = false;
  minutes = 60 * 24;
  count = 0;

  constructor(options: Options) {
    this.options = options;
  }

  attempt(where: string, action: () => void, otherwise?: () => void) {
    try {
      action();
    } catch (failure) {
      if (!(failure instanceof Unsupported)) {
        throw failure;
      }

      this.notes.gap(`${where}: ${failure.message}`);
      otherwise?.();
    }
  }

  value(expression: Expression, context: Context): Value {
    switch (expression.kind) {
      case "text":
        return concat(expression.parts.map((part) => (typeof part === "string" ? part : this.value(part, context))));

      case "number":
      case "constant":
        return expression.value;

      case "name":
        return this.name(expression.name, context, true);

      case "member":
        if (expression.target.kind === "name" && expression.target.name === "env") {
          return this.name(expression.name, context, false);
        }

        if (expression.target.kind === "name" && expression.target.name === "params") {
          return this.params.get(expression.name) ?? null;
        }

        throw new Unsupported(`"${expression.name}" is scripted code, which is not supported`);

      case "not": {
        const target = this.value(expression.target, context);

        return target instanceof Dynamic ? this.flag(`{ ! ${target.test}; }`) : condition(target) === "false";
      }

      case "choice": {
        const test = this.value(expression.test, context);

        if (!(test instanceof Dynamic)) {
          return this.value(condition(test) === "true" ? expression.yes : expression.no, context);
        }

        const [yes, no] = [word(this.value(expression.yes, context)), word(this.value(expression.no, context))];

        return new Dynamic(`"$(if ${test.test}; then printf %s ${yes}; else printf %s ${no}; fi)"`);
      }

      case "binary":
        return this.binary(expression, context);

      case "call":
        return this.method(expression, context);

      case "list":
        return expression.items.map((item) => {
          const value = this.value(item.value, context);

          if (value instanceof Dynamic) {
            throw new Unsupported("a list holds a value that is known only while the job runs");
          }

          return value;
        });
    }
  }

  flag(test: string) {
    return new Dynamic(`"$(if ${test}; then echo true; else echo false; fi)"`, test);
  }

  name(name: string, context: Context, bare: boolean): Value {
    const found = (bare ? context.names.get(name) : undefined) ?? context.local.get(name) ?? context.env.get(name) ?? (bare ? this.params.get(name) : undefined);

    if (found !== undefined) {
      return found;
    }

    if (bare && !RUNTIME.has(name)) {
      throw new Unsupported(`"${name}" has no value here`);
    }

    return variable(name);
  }

  binary({ operator, left: first, right: second }: Extract<Expression, { kind: "binary" }>, context: Context): Value {
    const left = this.value(first, context);

    if (operator === "&&" || operator === "||") {
      const and = operator === "&&";

      if (!(left instanceof Dynamic) && (condition(left) === "true") !== and) {
        return !and;
      }

      const right = this.value(second, context);

      if (!(left instanceof Dynamic)) {
        return right instanceof Dynamic ? this.flag(right.test) : condition(right) === "true";
      }

      return this.flag(`{ ${left.test} ${operator} ${condition(right)}; }`);
    }

    const right = this.value(second, context);
    const dynamic = left instanceof Dynamic || right instanceof Dynamic;

    if (operator === "+") {
      return typeof left === "number" && typeof right === "number" ? left + right : concat([left, right]);
    }

    if (operator !== "==" && operator !== "!=") {
      throw new Unsupported(`the operator "${operator}" is not supported`);
    }

    const equal = dynamic ? this.flag(`[ ${word(left)} = ${word(right)} ]`) : left === right;

    if (operator === "==") {
      return equal;
    }

    return equal instanceof Dynamic ? this.flag(`{ ! ${equal.test}; }`) : !equal;
  }

  method({ target, args }: Extract<Expression, { kind: "call" }>, context: Context): Value {
    if (target.kind === "name") {
      throw new Unsupported(target.name === "credentials" ? "credentials() has no value: Synapse keeps no credentials" : `${target.name}() gives a value of Jenkins, which is not supported`);
    }

    if (target.kind !== "member") {
      throw new Unsupported("scripted code is not supported");
    }

    const value = this.value(target.target, context);
    const other = args.length ? this.value(args[0].value, context) : null;

    if (value instanceof Dynamic || other instanceof Dynamic) {
      throw new Unsupported(`${target.name}() of a value that is known only while the job runs`);
    }

    const text = string(value);
    const part = string(other);

    switch (target.name) {
      case "trim":
        return text.trim();
      case "toLowerCase":
        return text.toLowerCase();
      case "toUpperCase":
        return text.toUpperCase();
      case "toString":
        return text;
      case "equals":
        return text === part;
      case "contains":
        return Array.isArray(value) ? value.includes(other) : text.includes(part);
      case "startsWith":
        return text.startsWith(part);
      case "endsWith":
        return text.endsWith(part);
    }

    throw new Unsupported(`${target.name}() is not supported`);
  }

  known(expression: Expression | undefined, context: Context, what: string): string {
    const value = expression ? this.value(expression, context) : "";

    if (value instanceof Dynamic) {
      throw new Unsupported(`${what} is known only while the job runs`);
    }

    return string(value);
  }

  sections(block: Statement[] | undefined, allowed: Set<string>, where: string) {
    const found = new Map<string, Call>();

    for (const item of block ?? []) {
      if (item.kind !== "call" || !allowed.has(item.name)) {
        throw new Unreadable(`${item.kind === "call" ? `"${item.name}"` : "this code"} is not a section of ${where}`, item.line);
      }

      found.set(item.name, item);
    }

    return found;
  }

  stage(call: Call): Stage {
    const name = literal(argument(call.args, "name"));

    return { name, title: `Stage "${name}"`, sections: this.sections(call.block, STAGE, `the stage "${name}"`) };
  }

  stageList(section: Call | undefined, where: string) {
    return (section?.block ?? []).map((item) => {
      if (item.kind !== "call" || item.name !== "stage") {
        throw new Unreadable(`only stages are allowed in ${where}`, item.line);
      }

      return this.stage(item);
    });
  }

  agent(section: Call, context: Context, inherited: Agent | null): Agent | null {
    const plain = section.args[0]?.value;

    if (plain) {
      const kind = literal(plain);

      if (kind === "any") {
        return { labels: [], image: "" };
      }

      if (kind === "none") {
        return null;
      }

      throw new Unsupported(`the agent "${kind}" is not supported`);
    }

    const agent: Agent = { labels: [], image: "" };

    for (const item of calls(section.block)) {
      const inner = item.block ? calls(item.block) : [];
      const setting = (name: string) => inner.find((entry) => entry.name === name)?.args[0]?.value;

      if (item.name === "label") {
        agent.labels.push(...this.labels(this.known(item.args[0]?.value, context, "the label"), context.where));
      } else if (item.name === "node") {
        agent.labels.push(...this.labels(this.known(setting("label"), context, "the label"), context.where));
      } else if (item.name === "docker") {
        agent.image = this.known(item.args[0]?.value ?? setting("image"), context, "the image");

        const label = setting("label");

        agent.labels.push(...(label ? this.labels(this.known(label, context, "the label"), context.where) : []));

        for (const entry of inner.filter(({ name }) => !["image", "label", "reuseNode", "alwaysPull"].includes(name))) {
          this.notes.change(`${context.where}: "${entry.name}" of the Docker agent has no effect`);
        }
      } else {
        throw new Unsupported(`the agent "${item.name}" is not supported`);
      }
    }

    if (agent.image) {
      this.sources.add(`the container image ${agent.image}`);
    }

    return agent.labels.length || agent.image ? agent : inherited;
  }

  labels(text: string, where: string) {
    if (text.includes("||")) {
      throw new Unsupported(`the label "${text}" is a choice, Synapse needs one label`);
    }

    return text.split("&&").flatMap((part) => {
      const label = part.trim().replace(/^\((.*)\)$/, "$1");

      if (label.startsWith("!")) {
        this.notes.change(`${where}: the label "${label}" has no effect, any node is accepted`);

        return [];
      }

      return label ? [/^(linux|windows|macos|docker)$/i.test(label) ? label.toLowerCase() : label] : [];
    });
  }

  environment(section: Call | undefined, context: Context) {
    const found = new Map<string, Value>();

    for (const item of section?.block ?? []) {
      if (item.kind !== "assign") {
        throw new Unreadable("only NAME = value is allowed in an environment", item.line);
      }

      const inner = { ...context, local: new Map([...context.local, ...found]) };

      this.attempt(`${context.where}, variable "${item.name}"`, () => found.set(item.name, this.value(item.value, inner)), () => found.set(item.name, ""));
    }

    return found;
  }

  test(statements: Statement[], context: Context, every = true): Value {
    const tests = calls(statements).map((item): Value => {
      switch (item.name) {
        case "allOf":
          return this.test(item.block ?? [], context);

        case "anyOf":
          return this.test(item.block ?? [], context, false);

        case "not": {
          const value = this.test(item.block ?? [], context);

          return value instanceof Dynamic ? this.flag(`{ ! ${value.test}; }`) : condition(value) === "false";
        }

        case "branch": {
          this.code = true;

          const pattern = this.known(argument(item.args, "pattern"), context, "the branch");

          if (!this.options.ref) {
            this.notes.change(`${context.where} is skipped: it needs the branch "${pattern}", fill in the branch`);
          }

          const expression = pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");

          return new RegExp(`^${expression}$`).test(this.options.ref.replace(/^refs\/heads\//, ""));
        }

        case "environment": {
          const name = this.known(argument(item.args, "name", -1), context, "the name");
          const value = this.known(argument(item.args, "value", -1), context, "the value");

          return this.compare(this.name(name, context, false), value);
        }

        case "equals":
          return this.compare(this.value(argument(item.args, "actual", -1)!, context), this.known(argument(item.args, "expected", -1), context, "the value"));

        case "expression": {
          if (item.broken || item.block?.length !== 1 || item.block[0].kind !== "call") {
            throw new Unsupported(`its condition is scripted code${item.broken ? ` (${item.broken})` : ""}`);
          }

          const [only] = item.block;

          if (only.name === "return" && only.args.length) {
            return this.value(only.args[0].value, context);
          }

          const target: Expression = only.name.split(".").slice(1).reduce<Expression>((value, name) => ({ kind: "member", target: value, name }), { kind: "name", name: only.name.split(".")[0] });

          return this.value(only.name ? (only.args.length ? { kind: "call", target, args: only.args } : target) : only.args[0].value, context);
        }

        case "beforeAgent":
        case "beforeInput":
        case "beforeOptions":
          return every;
      }

      throw new Unsupported(`the condition "${item.name}" is not supported`);
    });

    const fixed = tests.filter((value) => !(value instanceof Dynamic)).map((value) => condition(value) === "true");
    const open = tests.filter((value) => value instanceof Dynamic);

    if (fixed.some((value) => value !== every) || !open.length) {
      return fixed.some((value) => value !== every) ? !every : every;
    }

    return this.flag(`{ ${open.map((value) => value.test).join(every ? " && " : " || ")}; }`);
  }

  compare(value: Value, expected: string): Value {
    return value instanceof Dynamic ? this.flag(`[ ${value.word} = ${quote(expected)} ]`) : string(value) === expected;
  }

  open(workspace: Workspace, needs: string[], label: string, context: Context, when: When = "success"): Job {
    const { labels, image } = workspace.agent ?? { labels: [], image: "" };

    const job: Job = {
      name: this.names.next(label),
      label,
      agent: { labels: [...labels], image },
      needs,
      when,
      env: context.env,
      body: [],
      scripts: [],
      windows: labels.includes("windows"),
      stages: 0,
    };

    this.code ||= this.checkout && !!workspace.agent;

    if (this.checkout && workspace.agent && this.options.repository.trim()) {
      job.body.push(`sy_begin 'Checkout'`, `${this.clone(this.options.repository, this.options.ref, true)} || sy_code=1`);
    }

    this.jobs.push(job);

    return job;
  }

  clone(repository: string, ref: string, own: boolean, directory = "") {
    return `sy_checkout ${quote(gitUrl(repository))} ${quote(ref)} ${this.place(directory)} 0 true ${own ? 1 : 0}`;
  }

  place(directory: string) {
    return /^(\/|[A-Za-z]:)/.test(directory) ? quote(directory) : `"$WORKSPACE"${directory ? `/${quote(directory)}` : ""}`;
  }

  own(stage: Stage): boolean {
    const cells = stage.sections.get("matrix");

    return stage.sections.has("agent") || !!cells?.block?.some((item) => item.kind === "call" && item.name === "agent") || this.children(stage).some((child) => this.own(child));
  }

  children(stage: Stage) {
    const { sections } = stage;
    const matrix = sections.get("matrix");

    const inner = matrix ? calls(matrix.block).find((item) => item.name === "stages") : (sections.get("parallel") ?? sections.get("stages"));

    return this.stageList(inner, `"${stage.name}"`);
  }

  cells(stage: Stage, context: Context): Stage[] {
    const parallel = stage.sections.get("parallel");

    if (parallel) {
      return this.stageList(parallel, `"${stage.name}"`);
    }

    const block = calls(stage.sections.get("matrix")!.block);
    const find = (name: string) => block.find((item) => item.name === name);

    const axis = (call: Call) => {
      const get = (name: string) => calls(call.block).find((item) => item.name === name);

      return { name: literal(get("name")?.args[0]?.value), values: get("values")?.args.map((item) => literal(item.value)), not: get("notValues")?.args.map((item) => literal(item.value)) };
    };

    const axes = Object.fromEntries(calls(find("axes")?.block).map((item) => [axis(item).name, axis(item).values ?? []]));
    const excludes = calls(find("excludes")?.block).map((item) => calls(item.block).map(axis));

    const rows = matrices(axes).filter(
      (row) => !excludes.some((rules) => rules.every(({ name, values, not }) => (values ? values.includes(string(row[name])) : !not!.includes(string(row[name]))))),
    );

    return rows.map((row) => {
      const environment: Statement[] = Object.entries(row).map(([name, value]) => ({ kind: "assign", name, value: { kind: "text", parts: [string(value)] }, line: 0 }));
      const sections = new Map(block.filter((item) => item.name !== "axes" && item.name !== "excludes").map((item) => [item.name, item]));
      const own = sections.get("environment");

      sections.set("environment", { kind: "call", name: "environment", args: [], line: 0, ...own, block: [...environment, ...(own?.block ?? [])] });

      return { title: `Stage "${stage.name}"`, name: `${stage.name} (${Object.values(row).map(string).join(", ")})`, sections };
    });
  }

  arrange(stages: Stage[], workspace: Workspace, needs: string[], context: Context, guards: Value[]): string[] {
    let current = needs;

    for (const stage of stages) {
      const where = stage.title;
      const inner: Context = { ...context, where };
      const count = this.jobs.length;

      this.attempt(where, () => {
        current = this.put(stage, workspace, current, inner, guards);
      }, () => {
        this.jobs.length = Math.max(count, workspace.job ? this.jobs.indexOf(workspace.job) + 1 : 0);
        workspace.job?.body.push(`sy_skip ${quote(`${stage.name}: not supported`)} ''`);
      });
    }

    return current;
  }

  put(stage: Stage, outer: Workspace, needs: string[], context: Context, guards: Value[]): string[] {
    const { sections } = stage;
    const cells = sections.has("parallel") || sections.has("matrix");
    const nested = sections.get("stages");

    if (sections.has("input")) {
      throw new Unsupported("it waits for the answer of a person, which is not supported");
    }

    this.tools(sections.get("tools"), context.where);

    if (sections.has("options")) {
      this.notes.change(`${context.where}: its options have no effect`);
    }

    const own = sections.get("agent");
    const local = new Map([...context.local, ...this.environment(sections.get("environment"), context)]);
    const inner: Context = { ...context, local };
    const agent = own ? this.agent(own, inner, outer.agent) : outer.agent;
    const workspace: Workspace = own && agent ? { agent, job: null, used: false } : outer;

    if (!sections.has("steps") && !cells && !nested) {
      throw new Unsupported("it has no steps");
    }

    if (own && workspace !== outer) {
      outer.job = null;
    }

    if ((cells || nested) && this.children(stage).some((child) => this.own(child) || (cells && this.own(stage)))) {
      return this.spread(stage, workspace, needs, inner, guards);
    }

    if (!workspace.job) {
      if (workspace.used) {
        this.notes.change(`${context.where} starts in a new directory: files of the stages before are not there`);
      }

      workspace.job = this.open(workspace, needs, stage.name, inner);
      workspace.used = true;
      this.guard(workspace.job, guards);
    }

    this.inside(stage, workspace.job, inner);
    workspace.job.stages++;

    return [workspace.job.name];
  }

  guard(job: Job, guards: Value[]) {
    const tests = guards.filter((value) => value instanceof Dynamic).map((value) => value.test);

    if (tests.length) {
      job.body.unshift(`{ ${tests.join(" && ")}; } || { echo 'The condition of the stage is false'; exit 0; }`);
    }
  }

  spread(stage: Stage, workspace: Workspace, needs: string[], context: Context, guards: Value[]) {
    const { sections } = stage;
    const when = sections.get("when") ? this.test(sections.get("when")!.block ?? [], context) : true;

    if (!(when instanceof Dynamic) && condition(when) === "false") {
      return needs;
    }

    const inner = [...guards, when];
    let ends: string[];

    if (sections.has("stages")) {
      ends = this.arrange(this.stageList(sections.get("stages"), `"${stage.name}"`), workspace, needs, context, inner);
    } else {
      ends = this.cells(stage, context).flatMap((cell) => {
        const own: Workspace = { agent: workspace.agent, job: null, used: false };

        return this.arrange([cell], own, needs, context, inner);
      });

      workspace.job = null;
    }

    return this.after(sections.get("post"), workspace, ends, context, stage.name);
  }

  after(post: Call | undefined, workspace: Workspace, needs: string[], context: Context, name: string) {
    for (const item of this.conditions(post, context.where)) {
      const place: Workspace = { agent: workspace.agent, job: null, used: false };
      const when: When = item.name === "success" ? "success" : item.name === "failure" || item.name === "unsuccessful" ? "failure" : "always";
      const job = this.open(place, needs, `${name} ${item.name}`, context, when);

      this.notes.change(`${context.where}: the "${item.name}" steps run in a new directory, files of the stages are not there`);
      this.steps(item.block ?? [], job, { ...context, where: `${context.where}, "${item.name}"` });
    }

    return needs;
  }

  conditions(post: Call | undefined, where: string) {
    const found = calls(post?.block);

    for (const { name } of found.filter((item) => !POST.includes(item.name))) {
      this.notes.change(`${where}: the "${name}" steps never run, Synapse has no such state`);
    }

    return POST.flatMap((name) => found.filter((item) => item.name === name));
  }

  inside(stage: Stage, job: Job, context: Context) {
    const { sections } = stage;
    const own = context.where.startsWith("Stage") ? context : { ...context, where: stage.title };
    const when = sections.get("when") ? this.test(sections.get("when")!.block ?? [], own) : true;
    const title = quote(`Stage ${stage.name}`);

    if (!(when instanceof Dynamic) && condition(when) === "false") {
      job.body.push(`sy_skip ${title} ''`);

      return;
    }

    job.body.push(`if sy_ok && ${condition(when)}; then`, `sy_begin ${title}`, `export STAGE_NAME=${quote(stage.name)}`);

    if (sections.has("steps")) {
      this.steps(sections.get("steps")!.block ?? [], job, own);
    } else if (sections.has("stages")) {
      this.sequence(this.stageList(sections.get("stages"), `"${stage.name}"`), job, own);
    } else {
      this.together(this.cells(stage, own), job, own);
    }

    this.finish(sections.get("post"), job, own);
    job.body.push("else", `sy_skip ${title} ''`, "fi");
  }

  sequence(stages: Stage[], job: Job, context: Context) {
    for (const stage of stages) {
      const where = stage.title;
      const start = job.body.length;

      this.attempt(
        where,
        () => {
          if (stage.sections.has("input")) {
            throw new Unsupported("it waits for the answer of a person, which is not supported");
          }

          this.tools(stage.sections.get("tools"), where);

          const local = new Map([...context.local, ...this.environment(stage.sections.get("environment"), { ...context, where })]);

          this.inside(stage, job, { ...context, local, where });
        },
        () => {
          job.body.length = start;
          job.body.push(`sy_skip ${quote(`${stage.name}: not supported`)} ''`);
        },
      );
    }
  }

  together(stages: Stage[], job: Job, context: Context) {
    const numbers = stages.map((stage) => {
      const number = ++this.count;

      job.body.push("(", `sy_fork ${number}`);
      this.sequence([stage], job, context);
      job.body.push('exit "$sy_code"', `) > "$sy_root/f/log${number}" 2>&1 &`, `sy_p${number}=$!`);

      return number;
    });

    this.notes.change(`${context.where}: its parallel stages share one directory, so they run together on one node. Give each one its own agent to spread them`);
    numbers.forEach((number) => job.body.push(`sy_rc=0; wait "$sy_p${number}" || sy_rc=$?; cat "$sy_root/f/log${number}"; sy_end "$sy_rc" '' 0`));
  }

  finish(post: Call | undefined, job: Job, context: Context) {
    for (const item of this.conditions(post, context.where)) {
      const test = item.name === "success" ? "sy_ok" : item.name === "failure" || item.name === "unsuccessful" ? "! sy_ok" : "true";

      job.body.push(`if ${test}; then`, "sy_enter");
      this.steps(item.block ?? [], job, { ...context, where: `${context.where}, "${item.name}"` });
      job.body.push("sy_leave '' 0", "fi");
    }
  }

  steps(statements: Statement[], job: Job, context: Context) {
    for (const item of statements) {
      const start = job.body.length;
      const name = item.kind === "call" ? item.name || "expression" : item.kind === "if" ? "if" : item.name;

      this.attempt(
        `${context.where}, line ${item.line}`,
        () => this.step(item, job, context),
        () => {
          job.body.length = start;
          job.body.push(`sy_skip ${quote(`${name}: not supported`)} ''`);
        },
      );
    }
  }

  step(item: Statement, job: Job, context: Context) {
    if (item.kind === "assign") {
      const value = this.value(item.value, context);

      if (item.name.startsWith("env.")) {
        const name = item.name.slice(4);

        job.body.push(`export ${name}=${word(value)}`);
        context.local.set(name, variable(name));
      } else {
        context.names.set(item.name, value);
      }

      return;
    }

    if (item.kind === "if") {
      const test = this.value(item.test, context);

      if (!(test instanceof Dynamic)) {
        this.steps(condition(test) === "true" ? item.yes : item.no, job, context);

        return;
      }

      job.body.push(`if ${test.test}; then`, ":");
      this.steps(item.yes, job, context);
      job.body.push("else", ":");
      this.steps(item.no, job, context);
      job.body.push("fi");

      return;
    }

    const { name, args, block } = item;

    if (item.broken) {
      throw new Unsupported(`scripted code is not supported (${item.broken})`);
    }

    if (WRAPPERS.has(name) && block) {
      if (name === "timeout" || name === "lock") {
        this.notes.change(`The step "${name}" has no effect, its content runs`);
      }

      this.steps(block, job, context);

      return;
    }

    const single = (lines: string[]) => job.body.push("if sy_ok; then", "sy_rc=0", ...lines, 'sy_end "$sy_rc" "" 0', "fi");
    const place = this.place(context.directory);

    switch (name) {
      case "sh":
      case "bat":
      case "powershell":
      case "pwsh":
        return void single(this.script(name, args, job, context, place));

      case "echo":
        return void job.body.push(`sy_ok && printf '%s\\n' ${word(this.value(argument(args, "message")!, context))}`);

      case "error":
        return void job.body.push(`sy_ok && { printf '%s\\n' ${word(this.value(argument(args, "message")!, context))}; sy_code=1; }`);

      case "sleep": {
        const time = Number(this.known(argument(args, "time"), context, "the time"));
        const unit = this.known(argument(args, "unit", -1), context, "the unit") || "SECONDS";

        return void job.body.push(`sy_ok && sleep ${Math.round(time * (MINUTES[unit] ?? 1 / 60) * 60)}`);
      }

      case "checkout": {
        const target = args[0]?.value;

        if (!target || target.kind !== "name" || target.name !== "scm") {
          throw new Unsupported("only \"checkout scm\" is supported");
        }

        this.code = true;

        if (!this.options.repository.trim()) {
          throw new Unsupported("fill in the repository to check out the code");
        }

        return void single([`${this.clone(this.options.repository, this.options.ref, true, context.directory)} || sy_rc=$?`]);
      }

      case "git": {
        const url = this.known(argument(args, "url"), context, "the repository");
        const branch = this.known(argument(args, "branch", -1), context, "the branch");

        if (args.some((entry) => entry.name === "credentialsId")) {
          this.notes.change(`${context.where}: the credentials of "git" are not used, the node uses its own`);
        }

        return void single([`${this.clone(url, branch, false, context.directory)} || sy_rc=$?`]);
      }

      case "dir": {
        const path = this.known(argument(args, "path"), context, "the directory");
        const directory = join(context.directory, path);

        job.body.push(`mkdir -p ${this.place(directory)}`);

        return this.steps(block ?? [], job, { ...context, directory });
      }

      case "withEnv": {
        const local = new Map(context.local);

        for (const { value } of args[0]?.value.kind === "list" ? args[0].value.items : []) {
          const parts = value.kind === "text" ? value.parts : [];
          const [, variableName, rest] = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(typeof parts[0] === "string" ? parts[0] : "") ?? [];

          if (!variableName) {
            throw new Unsupported("withEnv takes a list of 'NAME=value'");
          }

          local.set(variableName, this.value({ kind: "text", parts: [rest, ...parts.slice(1)] }, { ...context, local }));
        }

        return this.steps(block ?? [], job, { ...context, local });
      }

      case "retry": {
        const times = Number(this.known(argument(args, "count"), context, "the number of tries"));
        const number = ++this.count;

        job.body.push("if sy_ok; then", `sy_try${number}=${times}`, "while :; do", "sy_code=0");
        this.steps(block ?? [], job, context);
        job.body.push(`sy_try${number}=$((sy_try${number} - 1))`, `if sy_ok || [ "$sy_try${number}" -le 0 ]; then break; fi`, "echo 'Trying again'", "done", "fi");

        return;
      }

      case "catchError":
      case "warnError": {
        const result = this.known(argument(args, "buildResult", -1), context, "the result") || (name === "warnError" ? "UNSTABLE" : "FAILURE");

        job.body.push("if sy_ok; then", "sy_enter");
        this.steps(block ?? [], job, context);
        job.body.push(`sy_leave '' ${result === "FAILURE" ? 0 : 1}`, "fi");

        return;
      }

      case "writeFile": {
        const file = join(context.directory, this.known(argument(args, "file", -1), context, "the file"));

        return void single([`printf '%s' ${word(this.value(argument(args, "text", -1)!, context))} > ${this.place(file)} || sy_rc=$?`]);
      }

      case "deleteDir":
      case "cleanWs":
        return void job.body.push(`(cd ${name === "cleanWs" ? '"$WORKSPACE"' : place} && rm -rf ./* ./.[!.]*)`);
    }

    throw new Unsupported(name ? `the step "${name}" is not supported` : "scripted code is not supported");
  }

  script(name: string, args: Argument[], job: Job, context: Context, place: string) {
    if (args.some((item) => item.name === "returnStdout" || item.name === "returnStatus")) {
      throw new Unsupported(`"${name}" that returns a value is scripted code, which is not supported`);
    }

    const source = argument(args, "script");

    if (!source) {
      throw new Unsupported(`"${name}" has no script`);
    }

    const body = this.value(source, context);
    const text = body instanceof Dynamic ? body.word : string(body);
    const local = [...context.local].filter(([variableName]) => IDENTIFIER.test(variableName)).map(([variableName, value]) => `export ${variableName}=${word(value)}`);
    const run = (file: string, line: string, content: Value) => [`printf '%s\\n' ${word(content)} > "$RUNNER_TEMP/${file}"`, "(", ...local, `cd ${place} && ${line}`, ") || sy_rc=$?"];

    if (name === "sh") {
      job.scripts.push(text);

      const shebang = /^\s*#!.*\b(bash|python3?|perl|ruby|node)\b/.exec(typeof body === "string" ? body : "")?.[1];

      if (shebang === "bash") {
        return run("step.sh", 'sy_bash "$RUNNER_TEMP/step.sh" plain', (body as string).trimStart());
      }

      return run("step.sh", shebang ? `exec ${shebang} "$RUNNER_TEMP/step.sh"` : 'exec sh -xe "$RUNNER_TEMP/step.sh"', body);
    }

    if (name === "bat") {
      job.windows = true;

      return run("step", 'sy_cmd "$RUNNER_TEMP/step"', body);
    }

    job.windows ||= name === "powershell";

    return run("step.ps1", 'sy_powershell "$RUNNER_TEMP/step.ps1"', body);
  }

  tools(section: Call | undefined, where: string) {
    const names = calls(section?.block).map((item) => item.name);

    if (names.length) {
      this.notes.change(`${where}: the node must have ${[...new Set(names)].join(", ")} installed, "tools" installs nothing`);
    }
  }

  settings(sections: Map<string, Call>, context: Context) {
    for (const item of calls(sections.get("options")?.block)) {
      if (item.name === "skipDefaultCheckout") {
        this.checkout = item.args.length > 0 && literal(item.args[0].value) === "false";
      } else if (item.name === "timeout") {
        const unit = literal(argument(item.args, "unit", -1)) || "MINUTES";

        this.minutes = Number(literal(argument(item.args, "time"))) * (MINUTES[unit] ?? 1);
      } else {
        this.notes.change(`The option "${item.name}" has no effect`);
      }
    }

    for (const name of ["triggers", "libraries"]) {
      if (sections.has(name)) {
        this.notes.change(name === "triggers" ? '"triggers" has no effect: the pipeline runs when you press the button' : "Shared libraries are not loaded");
      }
    }

    for (const item of calls(sections.get("parameters")?.block)) {
      const get = (name: string) => argument(item.args, name, -1);
      const name = literal(get("name"));
      const choices = get("choices");
      const options = choices?.kind === "list" ? choices.items.map((entry) => literal(entry.value)) : choices ? literal(choices).split("\n").filter(Boolean) : [];
      const type = item.name === "booleanParam" ? "boolean" : item.name === "choice" ? "choice" : "string";

      if (!["booleanParam", "choice", "string", "text"].includes(item.name)) {
        this.notes.gap(`The parameter "${name || item.name}": the type "${item.name}" is not supported, its value is empty`);
      }

      const field: Parameter = {
        name,
        type,
        options,
        description: get("description") ? this.known(get("description"), context, "the description") : "",
        value: get("defaultValue") ? this.known(get("defaultValue"), context, "the default") : type === "boolean" ? "false" : (options[0] ?? ""),
        required: false,
      };

      const value = this.options.inputs[name] ?? field.value;

      this.parameters.push(field);
      this.params.set(name, type === "boolean" ? value === "true" : value);
    }
  }

  start(job: Job) {
    const ref = this.options.ref.replace(/^refs\/heads\//, "");

    const fixed: [string, string][] = [
      ["CI", "true"],
      ["JENKINS_URL", ""],
      ["JOB_NAME", "synapse"],
      ["NODE_NAME", "synapse"],
      ["BRANCH_NAME", ref],
      ["GIT_BRANCH", ref],
      ["GIT_URL", this.options.repository.trim() && gitUrl(this.options.repository)],
      ["GIT_COMMIT", ""],
    ];

    const exports = [...fixed, ...[...this.params].map(([name, value]) => [name, string(value as Json)] as const)].filter(([name]) => IDENTIFIER.test(name));

    return [
      "export WORKSPACE=$GITHUB_WORKSPACE BUILD_NUMBER=${SYNAPSE_RUN-0} BUILD_ID=${SYNAPSE_RUN-0} BUILD_TAG=synapse-${SYNAPSE_RUN-0}",
      ...exports.map(([name, value]) => `export ${name}=${quote(value)}`),
      ...[...job.env].filter(([name]) => IDENTIFIER.test(name)).map(([name, value]) => `export ${name}=${word(value)}`),
    ];
  }

  build(job: Job): Entry {
    const image = job.agent.image;
    const labels = new Set(job.agent.labels);

    if (!image) {
      if (job.windows) {
        labels.add("windows");
      } else {
        toolLabels(job.scripts, `Job "${job.label}"`, this.notes).forEach((label) => labels.add(label));
      }
    }

    return [
      job.name,
      {
        ...DEFAULTS,
        command: program({ directory: "work", image: !!image, body: [...this.start(job), ...job.body], finish: [] }),
        needs: job.needs,
        runsOn: [...labels],
        image,
        timeoutSecs: Math.max(1, Math.round(this.minutes * 60)),
        when: job.when,
        label: job.label,
        summary: job.stages > 1 ? `${job.stages} stages` : "1 stage",
      },
    ];
  }

  run(statements: Statement[]): Plan {
    const pipeline = statements.findIndex((item) => item.kind === "call" && item.name === "pipeline");

    if (pipeline < 0) {
      throw new Unreadable("only declarative pipelines are supported: a Jenkinsfile with pipeline { } at the top", statements[0]?.line ?? 1);
    }

    const context: Context = { env: new Map(), local: new Map(), names: this.globals, directory: "", where: "The pipeline" };

    for (const [index, item] of statements.entries()) {
      if (index === pipeline) {
        continue;
      }

      const where = `Line ${item.line}`;

      this.attempt(where, () => {
        if (item.kind !== "assign") {
          throw new Unsupported(`code ${index < pipeline ? "before" : "after"} pipeline { } is scripted, which is not supported`);
        }

        this.globals.set(item.name, this.value(item.value, context));
      });
    }

    const sections = this.sections((statements[pipeline] as Call).block, PIPELINE, "the pipeline");

    this.settings(sections, context);
    this.tools(sections.get("tools"), "The pipeline");
    context.env = this.environment(sections.get("environment"), context);

    if (!sections.has("agent")) {
      throw new Unreadable("the pipeline has no agent", (statements[pipeline] as Call).line);
    }

    if (this.checkout && !this.options.repository.trim()) {
      this.notes.change("No code is checked out: fill in the repository to get what Jenkins checks out by itself");
    }

    const workspace: Workspace = { agent: this.agent(sections.get("agent")!, context, { labels: [], image: "" }), job: null, used: false };
    const stages = this.stageList(sections.get("stages"), "stages");

    if (!stages.length) {
      throw new Unreadable("the pipeline has no stages", (statements[pipeline] as Call).line);
    }

    const ends = this.arrange(stages, workspace, [], context, []);
    const post = sections.get("post");

    if (this.jobs.length === 1 && workspace.job) {
      this.finish(post, workspace.job, context);
    } else if (post) {
      this.after(post, workspace, ends, context, "Pipeline");
    }

    this.stages.push(...this.jobs.map((job) => this.build(job)));

    return { stages: this.stages, notes: this.notes.list(), parameters: this.parameters, checkout: this.code, sources: [...this.sources].sort() };
  }
}

export const translateJenkins = (text: string, options: Options): Plan => new Translator(options).run(parseGroovy(text));
