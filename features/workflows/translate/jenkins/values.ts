import { condition, flag } from "../expression";
import type { Expression } from "../groovy";
import { concat, Dynamic, quote, string, Unsupported, variable, word, type Value } from "../shell";
import type { Translator } from "./translator";
import type { Context } from "./types";

const RUNTIME = new Set(["WORKSPACE", "BUILD_NUMBER", "BUILD_ID", "BUILD_TAG", "BRANCH_NAME", "GIT_BRANCH", "GIT_COMMIT", "GIT_URL", "JOB_NAME", "NODE_NAME", "STAGE_NAME", "PATH", "HOME"]);

export const negate = (value: Value): Value => (value instanceof Dynamic ? flag(`{ ! ${value.test}; }`) : condition(value) === "false");

export function resolve(translator: Translator, expression: Expression, context: Context): Value {
  switch (expression.kind) {
    case "text":
      return concat(expression.parts.map((part) => (typeof part === "string" ? part : resolve(translator, part, context))));

    case "number":
    case "constant":
      return expression.value;

    case "name":
      return lookupName(translator, expression.name, context, true);

    case "member":
      if (expression.target.kind === "name" && expression.target.name === "env") {
        return lookupName(translator, expression.name, context, false);
      }

      if (expression.target.kind === "name" && expression.target.name === "params") {
        return translator.params.get(expression.name) ?? null;
      }

      throw new Unsupported(`"${expression.name}" is scripted code, which is not supported`);

    case "not": {
      const target = resolve(translator, expression.target, context);

      return negate(target);
    }

    case "choice": {
      const test = resolve(translator, expression.test, context);

      if (!(test instanceof Dynamic)) {
        return resolve(translator, condition(test) === "true" ? expression.yes : expression.no, context);
      }

      const [yes, no] = [word(resolve(translator, expression.yes, context)), word(resolve(translator, expression.no, context))];

      return new Dynamic(`"$(if ${test.test}; then printf %s ${yes}; else printf %s ${no}; fi)"`);
    }

    case "binary":
      return binary(translator, expression, context);

    case "call":
      return method(translator, expression, context);

    case "list":
      return expression.items.map((item) => {
        const value = resolve(translator, item.value, context);

        if (value instanceof Dynamic) {
          throw new Unsupported("a list holds a value that is known only while the job runs");
        }

        return value;
      });
  }
}

export function lookupName(translator: Translator, name: string, context: Context, bare: boolean): Value {
  const found = (bare ? context.names.get(name) : undefined) ?? context.local.get(name) ?? context.env.get(name) ?? (bare ? translator.params.get(name) : undefined);

  if (found !== undefined) {
    return found;
  }

  if (bare && !RUNTIME.has(name)) {
    throw new Unsupported(`"${name}" has no value here`);
  }

  return variable(name);
}

export function binary(translator: Translator, { operator, left: first, right: second }: Extract<Expression, { kind: "binary" }>, context: Context): Value {
  const left = resolve(translator, first, context);

  if (operator === "&&" || operator === "||") {
    const and = operator === "&&";

    if (!(left instanceof Dynamic) && (condition(left) === "true") !== and) {
      return !and;
    }

    const right = resolve(translator, second, context);

    if (!(left instanceof Dynamic)) {
      return right instanceof Dynamic ? flag(right.test) : condition(right) === "true";
    }

    return flag(`{ ${left.test} ${operator} ${condition(right)}; }`);
  }

  const right = resolve(translator, second, context);
  const dynamic = left instanceof Dynamic || right instanceof Dynamic;

  if (operator === "+") {
    return typeof left === "number" && typeof right === "number" ? left + right : concat([left, right]);
  }

  if (operator !== "==" && operator !== "!=") {
    throw new Unsupported(`the operator "${operator}" is not supported`);
  }

  const equal = dynamic ? flag(`[ ${word(left)} = ${word(right)} ]`) : left === right;

  if (operator === "==") {
    return equal;
  }

  return negate(equal);
}

export function method(translator: Translator, { target, args }: Extract<Expression, { kind: "call" }>, context: Context): Value {
  if (target.kind === "name") {
    throw new Unsupported(target.name === "credentials" ? "credentials() has no value: Synapse keeps no credentials" : `${target.name}() gives a value of Jenkins, which is not supported`);
  }

  if (target.kind !== "member") {
    throw new Unsupported("scripted code is not supported");
  }

  const value = resolve(translator, target.target, context);
  const other = args.length ? resolve(translator, args[0].value, context) : null;

  if (value instanceof Dynamic || other instanceof Dynamic) {
    throw new Unsupported(`${target.name}() of a value that is known only while the job runs`);
  }

  const text = string(value);
  const part = string(other);

  switch (target.name) {
    case "trim":
      return text.trim();
    case "toLowerCase":
      return text.toLowerCase();
    case "toUpperCase":
      return text.toUpperCase();
    case "toString":
      return text;
    case "equals":
      return text === part;
    case "contains":
      return Array.isArray(value) ? value.includes(other) : text.includes(part);
    case "startsWith":
      return text.startsWith(part);
    case "endsWith":
      return text.endsWith(part);
  }

  throw new Unsupported(`${target.name}() is not supported`);
}

export function constant(translator: Translator, expression: Expression | undefined, context: Context, what: string): string {
  const value = expression ? resolve(translator, expression, context) : "";

  if (value instanceof Dynamic) {
    throw new Unsupported(`${what} is known only while the job runs`);
  }

  return string(value);
}

export function compare(value: Value, expected: string): Value {
  return value instanceof Dynamic ? flag(`[ ${value.word} = ${quote(expected)} ]`) : string(value) === expected;
}
