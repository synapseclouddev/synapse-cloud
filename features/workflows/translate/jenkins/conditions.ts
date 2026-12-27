import { condition, flag } from "../expression";
import type { Expression, Statement } from "../groovy";
import { Dynamic, Unsupported, type Value } from "../shell";
import { argument, calls } from "./syntax";
import type { Translator } from "./translator";
import type { Context } from "./types";
import { compare, constant, lookupName, negate, resolve } from "./values";

export function evaluateTests(translator: Translator, statements: Statement[], context: Context, every = true): Value {
  const tests = calls(statements).map((item): Value => {
    switch (item.name) {
      case "allOf":
        return evaluateTests(translator, item.block ?? [], context);

      case "anyOf":
        return evaluateTests(translator, item.block ?? [], context, false);

      case "not":
        return negate(evaluateTests(translator, item.block ?? [], context));

      case "branch": {
        translator.code = true;

        const pattern = constant(translator, argument(item.args, "pattern"), context, "the branch");

        if (!translator.options.ref) {
          translator.notes.change(`${context.where} is skipped: it needs the branch "${pattern}", fill in the branch`);
        }

        const expression = pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");

        return new RegExp(`^${expression}$`).test(translator.options.ref.replace(/^refs\/heads\//, ""));
      }

      case "environment": {
        const name = constant(translator, argument(item.args, "name", -1), context, "the name");
        const value = constant(translator, argument(item.args, "value", -1), context, "the value");

        return compare(lookupName(translator, name, context, false), value);
      }

      case "equals":
        return compare(resolve(translator, argument(item.args, "actual", -1)!, context), constant(translator, argument(item.args, "expected", -1), context, "the value"));

      case "expression": {
        if (item.broken || item.block?.length !== 1 || item.block[0].kind !== "call") {
          throw new Unsupported(`its condition is scripted code${item.broken ? ` (${item.broken})` : ""}`);
        }

        const [only] = item.block;

        if (only.name === "return" && only.args.length) {
          return resolve(translator, only.args[0].value, context);
        }

        const target: Expression = only.name.split(".").slice(1).reduce<Expression>((value, name) => ({ kind: "member", target: value, name }), { kind: "name", name: only.name.split(".")[0] });

        return resolve(translator, only.name ? (only.args.length ? { kind: "call", target, args: only.args } : target) : only.args[0].value, context);
      }

      case "beforeAgent":
      case "beforeInput":
      case "beforeOptions":
        return every;
    }

    throw new Unsupported(`the condition "${item.name}" is not supported`);
  });

  const fixed = tests.filter((value) => !(value instanceof Dynamic)).map((value) => condition(value) === "true");
  const open = tests.filter((value) => value instanceof Dynamic);

  if (fixed.some((value) => value !== every) || !open.length) {
    return fixed.some((value) => value !== every) ? !every : every;
  }

  return flag(`{ ${open.map((value) => value.test).join(every ? " && " : " || ")}; }`);
}
