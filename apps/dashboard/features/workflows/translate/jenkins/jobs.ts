import { gitUrl } from "../builtins";
import { DEFAULTS, toolLabels, type Entry } from "../plan";
import { absolute, exportable } from "../script";
import { IDENTIFIER, program, quote, string, type Json } from "../shell";
import type { Translator } from "./translator";
import type { Context, Job, When, Workspace } from "./types";

export function openJob(translator: Translator, workspace: Workspace, needs: string[], label: string, context: Context, when: When = "success"): Job {
  const { labels, image } = workspace.agent ?? { labels: [], image: "" };

  const job: Job = {
    name: translator.names.next(label),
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

  translator.code ||= translator.checkout && !!workspace.agent;

  if (translator.checkout && workspace.agent && translator.options.repository.trim()) {
    job.body.push(`sy_begin 'Checkout'`, `${clone(translator.options.repository, translator.options.ref, true)} || sy_code=1`);
  }

  translator.jobs.push(job);

  return job;
}

export function clone(repository: string, ref: string, own: boolean, directory = "") {
  return `sy_checkout ${quote(gitUrl(repository))} ${quote(ref)} ${workspacePath(directory)} 0 true ${own ? 1 : 0}`;
}

export function workspacePath(directory: string) {
  return absolute(directory) ? quote(directory) : `"$WORKSPACE"${directory ? `/${quote(directory)}` : ""}`;
}

export function preamble(translator: Translator, job: Job) {
  const ref = translator.options.ref.replace(/^refs\/heads\//, "");

  const fixed: [string, string][] = [
    ["CI", "true"],
    ["JENKINS_URL", ""],
    ["JOB_NAME", "synapse"],
    ["NODE_NAME", "synapse"],
    ["BRANCH_NAME", ref],
    ["GIT_BRANCH", ref],
    ["GIT_URL", translator.options.repository.trim() && gitUrl(translator.options.repository)],
    ["GIT_COMMIT", ""],
  ];

  const exports = [...fixed, ...[...translator.params].map(([name, value]) => [name, string(value as Json)] as const)].filter(([name]) => IDENTIFIER.test(name));

  return [
    "export WORKSPACE=$GITHUB_WORKSPACE BUILD_NUMBER=${SYNAPSE_RUN-0} BUILD_ID=${SYNAPSE_RUN-0} BUILD_TAG=synapse-${SYNAPSE_RUN-0}",
    ...exports.map(([name, value]) => `export ${name}=${quote(value)}`),
    ...exportable(job.env),
  ];
}

export function jobEntry(translator: Translator, job: Job): Entry {
  const image = job.agent.image;
  const labels = new Set(job.agent.labels);

  if (!image) {
    if (job.windows) {
      labels.add("windows");
    } else {
      toolLabels(job.scripts, `Job "${job.label}"`, translator.notes).forEach((label) => labels.add(label));
    }
  }

  return [
    job.name,
    {
      ...DEFAULTS,
      command: program({ directory: "work", image: !!image, body: [...preamble(translator, job), ...job.body], finish: [] }),
      needs: job.needs,
      runsOn: [...labels],
      image,
      timeoutSecs: Math.max(1, Math.round(translator.minutes * 60)),
      when: job.when,
      label: job.label,
      summary: job.stages > 1 ? `${job.stages} stages` : "1 stage",
    },
  ];
}
