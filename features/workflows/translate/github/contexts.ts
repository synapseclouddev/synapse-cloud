import { Lookup, type Contexts } from "../expression";
import { Dynamic, quote, Unsupported, variable, type Value } from "../shell";
import { missing, type Translator } from "./translator";
import { lookup } from "./values";

export function githubContext(translator: Translator, inputs: Map<string, Value>, job: string): Lookup {
  const repository = translator.root.repository.replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "");
  const [owner, name] = /^[\w.-]+\/[\w.-]+$/.test(repository) ? repository.split("/") : ["", ""];
  const { ref } = translator.root;
  const full = !ref || ref.startsWith("refs/") || /^[\da-f]{40}$/.test(ref) ? ref : `refs/heads/${ref}`;

  const unknown = (path: string) => {
    translator.notes.change(`"${path}" is empty: a run from this page has no event of GitHub`);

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
    ref: () => full || missing(translator, "github.ref", "fill in the branch to give it a value"),
    ref_name: () => ref.replace(/^refs\/(heads|tags)\//, "") || missing(translator, "github.ref_name", "fill in the branch to give it a value"),
    ref_type: () => (ref.startsWith("refs/tags/") ? "tag" : "branch"),
    sha: () => variable("GITHUB_SHA"),
    workspace: () => variable("GITHUB_WORKSPACE"),
    run_id: () => variable("GITHUB_RUN_ID"),
    run_number: () => variable("GITHUB_RUN_NUMBER"),
    run_attempt: () => "1",
    job: () => job,
    workflow: () => translator.workflow,
    actor: () => "synapse",
    triggering_actor: () => "synapse",
    server_url: () => "https://github.com",
    api_url: () => "https://api.github.com",
    graphql_url: () => "https://api.github.com/graphql",
    env: () => variable("GITHUB_ENV"),
    path: () => variable("GITHUB_PATH"),
    token: () => missing(translator, "github.token", "Synapse gives no token, so calls to the GitHub API are anonymous"),
  };

  return new Lookup((field) => values[field.toLowerCase()]?.() ?? unknown(`github.${field}`));
}

export function sharedContexts(translator: Translator, inputs: Map<string, Value>, job: string): Contexts {
  return {
    github: githubContext(translator, inputs, job),
    inputs: lookup(inputs),
    secrets: new Lookup((name) => missing(translator, `secrets.${name}`, "Synapse keeps no secrets")),
    vars: new Lookup((name) => missing(translator, `vars.${name}`, "variables of the repository are not read")),
  };
}

export function runnerContext(labels: Set<string>, image: boolean) {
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

export function jobStatus() {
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
