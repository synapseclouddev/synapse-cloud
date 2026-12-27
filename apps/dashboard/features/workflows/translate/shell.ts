import { PRELUDE } from "./runtime";

export class Unsupported extends Error {}

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export class Dynamic {
  readonly word: string;
  readonly test: string;

  constructor(word: string, test = `[ -n ${word} ]`) {
    this.word = word;
    this.test = test;
  }
}

export type Value = Json | Dynamic;

const bytes = new TextEncoder();

const octal = (text: string) => [...bytes.encode(text)].map((byte) => `\\${byte.toString(8).padStart(3, "0")}`).join("");

export function quote(text: string) {
  const words = text
    .split(/([^\x00-\x7f]+)/)
    .filter(Boolean)
    .map((part) => (/[^\x00-\x7f]/.test(part) ? `"$(printf '${octal(part)}')"` : `'${part.replaceAll("'", "'\\''")}'`));

  return words.join("") || "''";
}

export function string(value: Json): string {
  if (value === null) {
    return "";
  }

  if (typeof value === "object") {
    return Array.isArray(value) ? "Array" : "Object";
  }

  return String(value);
}

export const word = (value: Value) => (value instanceof Dynamic ? value.word : quote(string(value)));

export function concat(parts: Value[]): Value {
  if (!parts.some((part) => part instanceof Dynamic)) {
    return parts.map((part) => string(part as Json)).join("");
  }

  const merged: Value[] = [];

  for (const part of parts) {
    const last = merged.at(-1);

    if (part instanceof Dynamic) {
      merged.push(part);
    } else if (merged.length && !(last instanceof Dynamic)) {
      merged[merged.length - 1] = string(last as Json) + string(part);
    } else if (string(part)) {
      merged.push(string(part));
    }
  }

  return new Dynamic(merged.map(word).join(""));
}

export const IDENTIFIER = /^[A-Za-z_]\w*$/;

export const variable = (name: string) => new Dynamic(`"\${${name}-}"`);

export const words = (text: string) =>
  [...text.matchAll(/(?:[^\s"']+|"(?:\\.|[^"\\])*"|'[^']*')+/g)].map(([item]) =>
    item.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'/g, (_, double, single) => single ?? double.replace(/\\(.)/g, "$1")),
  );

const functions = new Map(
  PRELUDE.split(/\n\n(?=sy_\w+\(\))/).map((text) => {
    const body = text.trim();

    return [/^sy_\w+/.exec(body)![0], body];
  }),
);

function needed(text: string) {
  const found = new Set<string>();
  const queue = [text];

  while (queue.length) {
    for (const [name] of queue.pop()!.matchAll(/\bsy_\w+/g)) {
      const body = functions.get(name);

      if (body && !found.has(name)) {
        found.add(name);
        queue.push(body);
      }
    }
  }

  return [...functions].filter(([name]) => found.has(name)).map(([, body]) => body.replace(/\n\n/g, "\n"));
}

export interface Program {
  directory: string;
  image: boolean;
  body: string[];
  finish: string[];
}

export function program({ directory, image, body, finish }: Program) {
  const start = [
    "set +e",
    "sy_root=$PWD sy_code=0 sy_stack= sy_names=",
    `sy_image=${image ? 1 : 0}`,
    "sy_cr=$(printf '\\r')",
    "sy_nl='\n'",
    'sy_home=${HOME:-$sy_root/h} sy_run=synapse-$$-$(date +%s)',
    'sy_tools=${SYNAPSE_TOOLS:-$sy_home/.synapse/tools}',
    "case $(uname -s) in Linux) RUNNER_OS=Linux ;; Darwin) RUNNER_OS=macOS ;; *) RUNNER_OS=Windows ;; esac",
    "case $(uname -m) in aarch64 | arm64) RUNNER_ARCH=ARM64 ;; i?86) RUNNER_ARCH=X86 ;; *) RUNNER_ARCH=X64 ;; esac",
    `GITHUB_WORKSPACE=$sy_root/${quote(directory)}`,
    "RUNNER_TEMP=$sy_root/t RUNNER_TOOL_CACHE=$sy_root/c",
    'mkdir -p "$GITHUB_WORKSPACE" t c f s p d h/r h/l',
    "GITHUB_ENV=$sy_root/f/env GITHUB_PATH=$sy_root/f/path GITHUB_OUTPUT=$sy_root/f/output GITHUB_STATE=$sy_root/f/state GITHUB_STEP_SUMMARY=$sy_root/f/summary",
    ': > "$GITHUB_STEP_SUMMARY"',
    "sy_files",
    "export RUNNER_OS RUNNER_ARCH GITHUB_WORKSPACE RUNNER_TEMP RUNNER_TOOL_CACHE GITHUB_ENV GITHUB_PATH GITHUB_OUTPUT GITHUB_STATE GITHUB_STEP_SUMMARY",
  ];

  const home = image
    ? []
    : [
        '[ -d "$sy_home/.docker" ] && export DOCKER_CONFIG="${DOCKER_CONFIG:-$sy_home/.docker}"',
        '[ -d "$sy_home/.rustup" ] && export RUSTUP_HOME="${RUSTUP_HOME:-$sy_home/.rustup}"',
        "export HOME=$sy_root/h",
        '[ "$RUNNER_OS" = Windows ] && export USERPROFILE="$HOME" APPDATA="$HOME/r" LOCALAPPDATA="$HOME/l"',
      ];

  const git = `[ -f "$HOME/.gitconfig" ] || printf '[core]\\n\\tautocrlf = false\\n\\tlongpaths = true\\n[safe]\\n\\tdirectory = *\\n' > "$HOME/.gitconfig"`;
  const text = [...start, ...home, git, ...body].join("\n");
  const stop = text.includes("sy_service ") ? 'docker ps -aq --filter "name=$sy_run-" | xargs docker rm -f > /dev/null 2>&1; ' : "";
  const trap = `trap '${stop}chmod -R u+w "$sy_root/h" 2>/dev/null' EXIT`;

  const end = ['[ -s "$GITHUB_STEP_SUMMARY" ] && { sy_begin Summary; cat "$GITHUB_STEP_SUMMARY"; }', ...finish, 'exit "$sy_code"'];

  return [...needed([text, ...end].join("\n")), trap, text, ...end].join("\n");
}
