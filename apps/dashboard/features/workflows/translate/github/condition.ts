import { condition, evaluate, truthy, unwrap, type Contexts, type Functions } from "../expression";
import { Dynamic, string, type Json, type Value } from "../shell";
import type { When } from "./types";

export const STATUS = /\b(always|success|failure|cancelled)\s*\(/i;

export const STEP_STATUS: Functions = {
  success: () => new Dynamic(`"$(sy_ok && echo true || echo false)"`, "sy_ok"),
  failure: () => new Dynamic(`"$(sy_ok && echo false || echo true)"`, "{ ! sy_ok; }"),
  always: () => true,
  cancelled: () => false,
};

export function gate(text: unknown, contexts: Contexts, needs: string[]): { when: When; test: string } {
  if (text === undefined) {
    return { when: "success", test: "" };
  }

  const source = unwrap(string(text as Json)) || "true";
  const status = STATUS.test(source);

  const outcome = (success: boolean): Value =>
    status || success ? evaluate(source, contexts, { success: () => success, failure: () => !success, always: () => true, cancelled: () => false }) : false;

  const good = outcome(true);
  const bad = needs.length ? outcome(false) : false;
  const possible = (value: Value) => value instanceof Dynamic || truthy(value);
  const when = possible(good) ? (possible(bad) ? "always" : "success") : possible(bad) ? "failure" : "never";

  if (!(good instanceof Dynamic) && !(bad instanceof Dynamic)) {
    return { when, test: "" };
  }

  return { when, test: `if [ "\${SYNAPSE_NEEDS-success}" = success ]; then ${condition(good)}; else ${condition(bad)}; fi` };
}
