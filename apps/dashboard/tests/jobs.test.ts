import assert from "node:assert/strict";
import { test } from "node:test";

import { parseWorkflow, runModule, split } from "@/lib/jobs";

const stage = (extra: string) => `jobs:\n  a:\n${extra}`;
const steps = "    steps:\n      - run: echo\n";

test("keeps a short script whole", () => {
  assert.deepEqual(split("echo ok"), { command: "echo ok", parts: {} });
});

test("splits a long script into variables without backslashes", () => {
  const script = `printf 'a\\n'\n${"#".repeat(40_000)}`;
  const { command, parts } = split(script);
  const joined = Object.values(parts).join("");

  assert.equal(Object.keys(parts).length, 3);
  assert.ok(command.includes("$SYNAPSE_SCRIPT_3"));
  assert.ok(!joined.includes("\\"));
  assert.equal(joined.replaceAll("\x01", "\\"), script);
});

test("rejects a timeout that is not a number of seconds", () => {
  for (const value of ["soon", "0", "-1", "1.5"]) {
    assert.throws(() => parseWorkflow(stage(`    timeout-secs: ${value}\n${steps}`)), /invalid timeout-secs/);
  }

  assert.equal(parseWorkflow(stage(`    timeout-secs: 60\n${steps}`)).get("a")!.timeoutSecs, 60);
});

test("rejects steps that are not a list", () => {
  for (const value of ["echo", "3", "{ run: echo }"]) {
    assert.throws(() => parseWorkflow(stage(`    steps: ${value}\n`)), /invalid steps/);
  }
});

test("rejects a step that is not a command", () => {
  assert.throws(() => parseWorkflow(stage(`${steps}      - echo\n`)), /invalid step/);
});

test("rejects an image that is not a name", () => {
  assert.throws(() => parseWorkflow(stage(`    image: 3.12\n${steps}`)), /invalid image/);
});

test("sends one task per batch of inputs", async (context) => {
  const sent: { method: string; path: string; body: unknown }[] = [];

  Object.assign(globalThis, { localStorage: { getItem: () => "token" } });
  context.mock.method(globalThis, "fetch", async (path: string, init: RequestInit) => {
    sent.push({ method: init.method ?? "GET", path, body: init.body });

    return Response.json(path === "/v1/modules" ? { sha: "abc" } : { task_id: sent.length });
  });

  const inputs = ["a", "b", "c"].map((name) => new File([name], name));

  await runModule({ module: new File(["wasm"], "m.wasm"), inputs, batch: 2, args: " x  y ", memoryMb: 64, timeoutSecs: 10 });

  const tasks = sent.filter((call) => call.path === "/v1/tasks").map((call) => JSON.parse(String(call.body)));

  assert.deepEqual(tasks.map((task) => task.input_names), [["a", "b"], ["c"]]);
  assert.deepEqual(tasks[0].args, ["x", "y"]);
  assert.equal(tasks[0].module_sha, "abc");
  assert.equal(sent.filter((call) => call.path.endsWith("/ready")).length, 2);
});
