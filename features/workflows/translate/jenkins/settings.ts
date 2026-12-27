import { literal, type Call } from "../groovy";
import type { Parameter } from "../plan";
import { argument, calls, MINUTES } from "./syntax";
import type { Translator } from "./translator";
import type { Context } from "./types";
import { constant } from "./values";

export function readSettings(translator: Translator, sections: Map<string, Call>, context: Context) {
  for (const item of calls(sections.get("options")?.block)) {
    if (item.name === "skipDefaultCheckout") {
      translator.checkout = item.args.length > 0 && literal(item.args[0].value) === "false";
    } else if (item.name === "timeout") {
      const unit = literal(argument(item.args, "unit", -1)) || "MINUTES";

      translator.minutes = Number(literal(argument(item.args, "time"))) * (MINUTES[unit] ?? 1);
    } else {
      translator.notes.change(`The option "${item.name}" has no effect`);
    }
  }

  for (const name of ["triggers", "libraries"]) {
    if (sections.has(name)) {
      translator.notes.change(name === "triggers" ? '"triggers" has no effect: the pipeline runs when you press the button' : "Shared libraries are not loaded");
    }
  }

  readParameters(translator, sections, context);
}

function readParameters(translator: Translator, sections: Map<string, Call>, context: Context) {
  for (const item of calls(sections.get("parameters")?.block)) {
    const get = (name: string) => argument(item.args, name, -1);
    const name = literal(get("name"));
    const choices = get("choices");
    const options = choices?.kind === "list" ? choices.items.map((entry) => literal(entry.value)) : choices ? literal(choices).split("\n").filter(Boolean) : [];
    const type = item.name === "booleanParam" ? "boolean" : item.name === "choice" ? "choice" : "string";

    if (!["booleanParam", "choice", "string", "text"].includes(item.name)) {
      translator.notes.gap(`The parameter "${name || item.name}": the type "${item.name}" is not supported, its value is empty`);
    }

    const field: Parameter = {
      name,
      type,
      options,
      description: get("description") ? constant(translator, get("description"), context, "the description") : "",
      value: get("defaultValue") ? constant(translator, get("defaultValue"), context, "the default") : type === "boolean" ? "false" : (options[0] ?? ""),
      required: false,
    };

    const value = translator.options.inputs[name] ?? field.value;

    translator.parameters.push(field);
    translator.params.set(name, type === "boolean" ? value === "true" : value);
  }
}
