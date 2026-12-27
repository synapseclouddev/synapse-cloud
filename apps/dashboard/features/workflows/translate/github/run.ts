import { template } from "../expression";
import { absolute, CMD, PLAIN_BASH, POWERSHELL, scriptLines } from "../script";
import { concat, Dynamic, quote, string, Unsupported, word, type Value } from "../shell";
import type { Step } from "./types";
import { evaluated, known } from "./values";

export function runScript(step: Step) {
  const { build, exported, settle } = step;
  const { file, directory, line, script } = command(step);

  settle(scriptLines(file, script, exported, directory, line));

  build.open ||= build.scripts.at(-1)!.includes("GITHUB_ENV");
}

function command({ raw, scope, build, contexts, functions }: Step) {
  const text = string(raw.run).replaceAll("\r\n", "\n");
  const script = template(text, contexts, functions);
  const shell = string(known(evaluated(raw.shell ?? scope.defaults.shell, contexts, functions), "the shell")) || (build.windows ? "pwsh" : "");
  const directory = evaluated(raw["working-directory"] ?? scope.defaults.directory, contexts, functions);

  build.scripts.push(typeof script === "string" ? script : text);

  const place = directory instanceof Dynamic ? "" : string(directory);
  const inside = `"$GITHUB_WORKSPACE"${place ? `/${quote(place)}` : ""}`;
  const target = directory instanceof Dynamic ? directory.word : absolute(place) ? quote(place) : inside;
  const make = (file: string, line: string, body: Value = script) => ({ file, directory: target, line, script: word(body) });

  switch (shell) {
    case "":
      return make("step.sh", PLAIN_BASH);
    case "bash":
      return make("step.sh", 'sy_bash "$RUNNER_TEMP/step.sh" strict');
    case "sh":
      return make("step.sh", 'exec sh -e "$RUNNER_TEMP/step.sh"');
    case "python":
      return make("step.py", 'exec python "$RUNNER_TEMP/step.py"');
    case "cmd":
      return make("step", CMD, concat(["@echo off\n", script]));
    case "pwsh":
    case "powershell":
      return make(
        "step.ps1",
        POWERSHELL,
        concat(["$ErrorActionPreference = 'stop'\n", script, "\nif ((Test-Path -LiteralPath variable:\\LASTEXITCODE)) { exit $LASTEXITCODE }"]),
      );
  }

  if (!shell.includes("{0}")) {
    throw new Unsupported(`the shell "${shell}" is not supported`);
  }

  return make("step.sh", shell.replaceAll("{0}", '"$RUNNER_TEMP/step.sh"'));
}
