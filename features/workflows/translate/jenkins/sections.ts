import { literal, Unreadable, type Call, type Statement } from "../groovy";
import { argument, calls } from "./syntax";
import type { Stage } from "./types";

export const PIPELINE = new Set(["agent", "stages", "environment", "options", "parameters", "triggers", "tools", "post", "libraries"]);

export const STAGE = new Set(["agent", "stages", "steps", "parallel", "matrix", "environment", "options", "tools", "post", "when", "input", "failFast"]);

export function readSections(block: Statement[] | undefined, allowed: Set<string>, where: string) {
  const found = new Map<string, Call>();

  for (const item of block ?? []) {
    if (item.kind !== "call" || !allowed.has(item.name)) {
      throw new Unreadable(`${item.kind === "call" ? `"${item.name}"` : "this code"} is not a section of ${where}`, item.line);
    }

    found.set(item.name, item);
  }

  return found;
}

export function readStage(call: Call): Stage {
  const name = literal(argument(call.args, "name"));

  return { name, title: `Stage "${name}"`, sections: readSections(call.block, STAGE, `the stage "${name}"`) };
}

export function stageList(section: Call | undefined, where: string) {
  return (section?.block ?? []).map((item) => {
    if (item.kind !== "call" || item.name !== "stage") {
      throw new Unreadable(`only stages are allowed in ${where}`, item.line);
    }

    return readStage(item);
  });
}

export function ownsAgent(stage: Stage): boolean {
  const cells = stage.sections.get("matrix");

  return stage.sections.has("agent") || !!cells?.block?.some((item) => item.kind === "call" && item.name === "agent") || children(stage).some((child) => ownsAgent(child));
}

export function children(stage: Stage) {
  const { sections } = stage;
  const matrix = sections.get("matrix");

  const inner = matrix ? calls(matrix.block).find((item) => item.name === "stages") : (sections.get("parallel") ?? sections.get("stages"));

  return stageList(inner, `"${stage.name}"`);
}
