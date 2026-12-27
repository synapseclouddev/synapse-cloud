import { Unreadable, type Call } from "../groovy";
import type { Value } from "../shell";
import { calls } from "./syntax";
import { attempt, type Translator } from "./translator";
import type { Context } from "./types";
import { resolve } from "./values";

export function readEnvironment(translator: Translator, section: Call | undefined, context: Context) {
  const found = new Map<string, Value>();

  for (const item of section?.block ?? []) {
    if (item.kind !== "assign") {
      throw new Unreadable("only NAME = value is allowed in an environment", item.line);
    }

    const inner = { ...context, local: new Map([...context.local, ...found]) };

    attempt(translator, `${context.where}, variable "${item.name}"`, () => found.set(item.name, resolve(translator, item.value, inner)), () => found.set(item.name, ""));
  }

  return found;
}

export function noteTools(translator: Translator, section: Call | undefined, where: string) {
  const names = calls(section?.block).map((item) => item.name);

  if (names.length) {
    translator.notes.change(`${where}: the node must have ${[...new Set(names)].join(", ")} installed, "tools" installs nothing`);
  }
}
