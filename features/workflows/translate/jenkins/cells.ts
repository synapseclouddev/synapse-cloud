import { literal, type Call, type Statement } from "../groovy";
import { matrices } from "../matrix";
import { string } from "../shell";
import { stageList } from "./sections";
import { calls } from "./syntax";
import type { Stage } from "./types";

export function cellsOf(stage: Stage): Stage[] {
  const parallel = stage.sections.get("parallel");

  if (parallel) {
    return stageList(parallel, `"${stage.name}"`);
  }

  const block = calls(stage.sections.get("matrix")!.block);
  const find = (name: string) => block.find((item) => item.name === name);

  const axis = (call: Call) => {
    const get = (name: string) => calls(call.block).find((item) => item.name === name);

    return { name: literal(get("name")?.args[0]?.value), values: get("values")?.args.map((item) => literal(item.value)), not: get("notValues")?.args.map((item) => literal(item.value)) };
  };

  const axes = Object.fromEntries(calls(find("axes")?.block).map((item) => [axis(item).name, axis(item).values ?? []]));
  const excludes = calls(find("excludes")?.block).map((item) => calls(item.block).map(axis));

  const rows = matrices(axes).filter(
    (row) => !excludes.some((rules) => rules.every(({ name, values, not }) => (values ? values.includes(string(row[name])) : !not!.includes(string(row[name]))))),
  );

  return rows.map((row) => {
    const environment: Statement[] = Object.entries(row).map(([name, value]) => ({ kind: "assign", name, value: { kind: "text", parts: [string(value)] }, line: 0 }));
    const sections = new Map(block.filter((item) => item.name !== "axes" && item.name !== "excludes").map((item) => [item.name, item]));
    const own = sections.get("environment");

    sections.set("environment", { kind: "call", name: "environment", args: [], line: 0, ...own, block: [...environment, ...(own?.block ?? [])] });

    return { title: `Stage "${stage.name}"`, name: `${stage.name} (${Object.values(row).map(string).join(", ")})`, sections };
  });
}
