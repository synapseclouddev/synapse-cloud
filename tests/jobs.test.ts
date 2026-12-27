import assert from "node:assert/strict";
import { test } from "node:test";

import { runModule } from "@/lib/jobs";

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
