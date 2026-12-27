import { Lookup } from "./expression";
import { Dynamic, quote, string, Unsupported, word, type Value } from "./shell";

export interface Job {
  repository: string;
  ref: string;
  change: (message: string) => void;
}

export type Inputs = Map<string, Value>;
export type Builtin = (inputs: Inputs, job: Job) => string;

const text = (inputs: Inputs, name: string) => {
  const value = inputs.get(name) ?? "";

  if (value instanceof Dynamic) {
    throw new Unsupported(`"${name}" is known only while the job runs`);
  }

  return string(value);
};

const CHECKOUT_INPUTS = new Set([
  "repository", "ref", "submodules", "fetch-depth", "path", "token", "persist-credentials", "clean", "set-safe-directory",
  "fetch-tags", "show-progress", "github-server-url", "allow-unsafe-pr-checkout",
]);

export function gitUrl(repository: string) {
  const name = repository.trim().replace(/\/+$/, "");

  return /^[\w.-]+\/[\w.-]+$/.test(name) ? `https://github.com/${name.replace(/\.git$/, "")}.git` : name;
}

function checkout(inputs: Inputs, job: Job) {
  const own = !inputs.get("repository") || inputs.get("repository") === job.repository;
  const repository = inputs.get("repository") || job.repository;

  if (!repository) {
    throw new Unsupported("fill in the repository to check out the code");
  }

  for (const name of inputs.keys()) {
    if (!CHECKOUT_INPUTS.has(name)) {
      job.change(`checkout: the input "${name}" has no effect`);
    }
  }

  const url = repository instanceof Dynamic ? `https://github.com/${repository.word}.git` : quote(gitUrl(string(repository)));
  const ref = inputs.get("ref") || (own ? job.ref : "");
  const path = text(inputs, "path");
  const submodules = text(inputs, "submodules").toLowerCase() || "false";
  const depth = text(inputs, "fetch-depth") || "1";

  return `sy_checkout ${url} ${word(ref)} "$GITHUB_WORKSPACE"${path ? `/${quote(path)}` : ""} ${quote(depth)} ${quote(submodules)} ${own ? 1 : 0}`;
}

function versioned(command: string, inputs: Inputs, name: string, file: string, fallback: string, files: RegExp, trim: string) {
  const version = inputs.get(name);

  if (version) {
    return `${command} ${word(version)}`;
  }

  const source = text(inputs, file) || fallback;

  if (!source) {
    return `${command} ''`;
  }

  if (!files.test(source)) {
    throw new Unsupported(`"${file}: ${source}" is not supported, give the version`);
  }

  return `${command} "$(cd "$GITHUB_WORKSPACE" && ${trim.replace("FILE", quote(source))})"`;
}

const PYPROJECT = `case FILE in *.toml) sed -n 's/^ *requires-python *= *["'"'"']\\([^"'"'"']*\\).*/\\1/p' FILE ;; *) cat FILE ;; esac`;

const python: Builtin = (inputs) => {
  const file = text(inputs, "python-version-file");
  const read = PYPROJECT.replaceAll("FILE", quote(file));

  return versioned("sy_setup_python", inputs, "python-version", "python-version-file", "", /(^|\/)(\.python-version|pyproject\.toml)$/, read);
};

const node: Builtin = (inputs, job) => {
  if (inputs.get("registry-url")) {
    job.change("setup-node: the registry and its token are not set up, so publishing a package fails");
  }

  return versioned("sy_setup_node", inputs, "node-version", "node-version-file", "", /(^|\/)(\.nvmrc|\.node-version)$/, "tr -d '\\r\\n' < FILE");
};

const cache: Builtin = (_, job) => {
  job.change("Caches are not kept between runs: cache steps do nothing");

  return "echo 'Synapse keeps no cache'";
};

const artifact: Builtin = () => {
  throw new Unsupported("files do not pass between jobs, so artifacts are not stored");
};

const service: Builtin = () => {
  throw new Unsupported("it needs a service that exists only on GitHub");
};

export const BUILTINS: Record<string, Builtin> = {
  "actions/checkout": checkout,
  "actions/setup-python": python,
  "actions/setup-node": node,
  "actions/cache": cache,
  "actions/cache/restore": cache,
  "actions/cache/save": cache,
  "actions/upload-artifact": artifact,
  "actions/upload-artifact/merge": artifact,
  "actions/download-artifact": artifact,
  "actions/upload-pages-artifact": artifact,
  "actions/configure-pages": service,
  "actions/deploy-pages": service,
  "actions/dependency-review-action": service,
  "actions/attest": service,
  "actions/attest-build-provenance": service,
  "actions/attest-sbom": service,
  "github/codeql-action/init": service,
  "github/codeql-action/autobuild": service,
  "github/codeql-action/analyze": service,
  "github/codeql-action/upload-sarif": service,
};

export const nothing = new Lookup(() => null);
