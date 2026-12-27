import { template } from "../expression";
import { containerImage } from "../script";
import { quote, string, Unsupported, word, words, type Value } from "../shell";
import { settings } from "./inputs";
import type { Translator } from "./translator";
import type { Build, Step } from "./types";
import type { Action } from "./uses";
import { known, many } from "./values";
import { variables } from "./variables";

export function dockerAction(translator: Translator, step: Step, action: Action) {
  const { scope, build, functions, env, settle } = step;
  const { given, runs, directory, base, fetch, inner } = action;
  const number = ++build.count;
  const args = given.get("args");
  const image = string(runs.image ?? "");
  const remote = image.startsWith("docker://");
  const file = image.replace(/^\.\//, "");
  const tag = `synapse-action-${directory.toLowerCase() || "local"}-${number}`.replace(/[^a-z0-9-]+/g, "-");
  const entry = given.get("entrypoint") ?? runs.entrypoint;
  const options = settings(action).map((item) => `-e ${item}`);
  const line = args === undefined ? many(runs.args).map((item) => word(template(item, inner, functions))) : words(string(known(args, "args"))).map(quote);
  const own = variables(runs.env, inner, functions);
  const context = file.includes("/") ? `${base}/${quote(file.slice(0, file.lastIndexOf("/")))}` : base;

  if (entry) {
    options.push(`--entrypoint ${word(entry)}`);
  }

  settle([
    `${fetch} || sy_rc=$?`,
    ...(remote ? [] : [`[ "$sy_rc" != 0 ] || docker build -q -t ${tag} -f ${base}/${quote(file)} ${context} || sy_rc=$?`]),
    ...dockerRun(translator, build, remote ? image.slice(9) : tag, new Map([...scope.env, ...env, ...own]), options, line, remote),
  ]);

  build.open = true;
}

export function dockerRun(translator: Translator, build: Build, image: string, env: Map<string, Value>, options: string[], args: string[], download = true) {
  if (build.image) {
    throw new Unsupported("an action that runs in Docker cannot start inside a job with a container");
  }

  build.docker = true;

  if (download) {
    translator.sources.add(containerImage(image));
  }

  const files = ["env", "path", "output", "state"].map((name) => `-e GITHUB_${name.toUpperCase()}=/github/file_commands/${name}`);
  const given = [...env].map(([name, value]) => `-e ${quote(`${name}=`)}${word(value)}`);

  const passed = [
    "CI", "GITHUB_ACTIONS", "GITHUB_REPOSITORY", "GITHUB_REPOSITORY_OWNER", "GITHUB_REF", "GITHUB_REF_NAME", "GITHUB_SHA",
    "GITHUB_EVENT_NAME", "GITHUB_SERVER_URL", "GITHUB_API_URL", "GITHUB_RUN_ID", "GITHUB_JOB", "GITHUB_WORKFLOW",
    "GITHUB_WORKSPACE=/github/workspace", "GITHUB_STEP_SUMMARY=/github/file_commands/summary",
    "GITHUB_EVENT_PATH=/github/file_commands/event", "RUNNER_TEMP=/github/runner_temp", "RUNNER_OS=Linux",
  ].map((name) => `-e ${name}`);

  return ['if [ "$sy_rc" = 0 ]; then', `( sy_docker ${[...passed, ...files, ...given, ...options, quote(image), ...args].join(" ")} ) || sy_rc=$?`, "fi"];
}
