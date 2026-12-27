import { Lookup, template, type Contexts, type Functions } from "../expression";
import { Dynamic, string, Unsupported, type Json, type Value } from "../shell";
import type { Doc, Result } from "./types";

export const many = (value: unknown): string[] => (value === undefined || value === null ? [] : [value].flat().map(String));

export const key = (text: string) => text.replace(/\W/g, "_").toUpperCase();

export const record = (value: unknown): Doc => (value && typeof value === "object" && !Array.isArray(value) ? (value as Doc) : {});

export const text = (value: Json | undefined) => (typeof value === "string" ? value : undefined);

export const flag = (value: Json) => value === true || string(value).toLowerCase() === "true";

export const lookup = (values: Map<string, Value>) =>
  new Lookup((name) => [...values].find(([item]) => item.toLowerCase() === name.toLowerCase())?.[1] ?? null);

export const results = (steps: Map<string, Result>) =>
  new Lookup((name) => {
    const found = steps.get(name);

    return found ? new Lookup((field) => (field === "outputs" ? found.outputs : field === "outcome" ? found.outcome : field === "conclusion" ? found.conclusion : null)) : null;
  });

export function known(value: Value, what: string): Json {
  if (value instanceof Dynamic) {
    throw new Unsupported(`${what} depends on a value that is known only while the job runs`);
  }

  return value;
}

export const leaves = (value: Json): string[] => {
  if (Array.isArray(value)) {
    return value.flatMap(leaves);
  }

  return value && typeof value === "object" ? Object.values(value).flatMap(leaves) : [string(value)].filter(Boolean);
};

export const evaluated = (value: unknown, contexts: Contexts, functions?: Functions): Value =>
  typeof value === "string" ? template(value, contexts, functions) : ((value ?? "") as Json);
