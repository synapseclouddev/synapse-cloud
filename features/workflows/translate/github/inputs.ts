import { quote, word } from "../shell";
import type { Action } from "./uses";

const input = (name: string) => `INPUT_${name.replaceAll(" ", "_").toUpperCase()}=`;

export function settings({ values, given }: Action) {
  const args = given.get("args");
  const extra = args !== undefined && !values.has("args") ? [["args", args] as const] : [];

  return [...values, ...extra].map(([item, value]) => `${quote(input(item))}${word(value)}`);
}
