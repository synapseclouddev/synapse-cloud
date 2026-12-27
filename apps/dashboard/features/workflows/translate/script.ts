import { IDENTIFIER, word, type Value } from "./shell";

export const CMD = 'sy_cmd "$RUNNER_TEMP/step"';
export const POWERSHELL = 'sy_powershell "$RUNNER_TEMP/step.ps1"';
export const PLAIN_BASH = 'sy_bash "$RUNNER_TEMP/step.sh" plain';

export const absolute = (path: string) => /^(\/|[A-Za-z]:)/.test(path);

export const containerImage = (image: string) => `the container image ${image}`;

export const exportable = (values: Map<string, Value>) => [...values].filter(([name]) => IDENTIFIER.test(name)).map(([name, value]) => `export ${name}=${word(value)}`);

export const scriptLines = (file: string, content: string, exports: string[], directory: string, line: string) => [
  `printf '%s\\n' ${content} > "$RUNNER_TEMP/${file}"`,
  "(",
  ...exports,
  `cd ${directory} && ${line}`,
  ") || sy_rc=$?",
];
