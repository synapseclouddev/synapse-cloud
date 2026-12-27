import { template, type Contexts, type Functions } from "../expression";
import { exportable } from "../script";
import { IDENTIFIER, type Value } from "../shell";
import type { Translator } from "./translator";
import { evaluated, known, record } from "./values";

export function variables(values: unknown, contexts: Contexts, functions: Functions = {}) {
  const raw = typeof values === "string" ? record(known(template(values, contexts, functions), "the list of variables")) : record(values);

  return new Map<string, Value>(Object.entries(raw).map(([name, value]) => [name, evaluated(value, contexts, functions)]));
}

export function exportNamed(translator: Translator, values: Map<string, Value>, where: string) {
  for (const name of values.keys()) {
    if (!IDENTIFIER.test(name)) {
      translator.notes.change(`${where}: the variable "${name}" is left out, a shell cannot hold this name`);
    }
  }

  return exportable(values);
}
