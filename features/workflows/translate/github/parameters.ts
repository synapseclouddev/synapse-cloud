import type { Parameter } from "../plan";
import { string } from "../shell";
import type { Doc } from "./types";
import { many, record } from "./values";

export function parameters(doc: Doc): Parameter[] {
  const triggers = record(doc.on);
  const inputs = record(record(triggers.workflow_dispatch ?? triggers.workflow_call).inputs);

  return Object.entries(inputs).map(([name, raw]) => {
    const spec = record(raw);
    const type = spec.type === "boolean" || spec.type === "choice" ? spec.type : "string";

    return {
      name,
      description: string(spec.description ?? ""),
      type,
      options: many(spec.options),
      value: string(spec.default ?? (type === "boolean" ? false : type === "choice" ? (many(spec.options)[0] ?? "") : "")),
      required: spec.required === true,
    };
  });
}
