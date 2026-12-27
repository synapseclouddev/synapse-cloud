import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { setImmediate } from "node:timers/promises";

import { drafted, joinSource, splitSource, splitTitle } from "@/features/workflows/card";
import { CARD_HEIGHT, columns, layout } from "@/features/workflows/graph";
import { describe, translateLater, translationRequest } from "@/features/workflows/translation";
import type { NewStage, Translation } from "@/lib/api";
import { runWorkflow } from "@/lib/jobs";

const PARALLEL = [
  { name: "build", needs: [] },
  { name: "unit", needs: ["build"] },
  { name: "integration", needs: ["build"] },
  { name: "package", needs: ["unit", "integration"] },
  { name: "deploy", needs: ["package"] },
];

const STAGE: NewStage = {
  name: "test",
  needs: ["build"],
  when: "success",
  optional: false,
  groups: [],
  reports: false,
  shards: 2,
  command: "npm test",
  runs_on: ["docker"],
  image: "node:22",
  env: {},
  memory_mb: 0,
  timeout_secs: 3600,
  retries: 1,
  cpu_millis: 500,
  avoid: ["on-battery"],
  tolerates: ["gpu"],
};

const translation = (values: Partial<Translation> = {}): Translation => ({
  format: "synapse",
  stages: [STAGE],
  notes: [],
  parameters: [],
  sources: [],
  checkout: false,
  ...values,
});

function serve(context: TestContext, answer: (path: string, init: RequestInit) => Promise<Response>) {
  Object.assign(globalThis, { localStorage: { getItem: () => "token" } });
  context.mock.method(globalThis, "fetch", answer);
}

const ask = (text: string) =>
  new Promise<{ answer?: Translation; failure?: string }>((resolve) => {
    translateLater({ text }, 0, (answer) => resolve({ answer }), (failure) => resolve({ failure }));
  });

test("groups parallel stages in one column", () => {
  assert.deepEqual(columns(PARALLEL), [["build"], ["unit", "integration"], ["package"], ["deploy"]]);
});

test("draws one edge per dependency and nothing else", () => {
  const edges = layout(PARALLEL, 1600).edges.map((edge) => `${edge.from}>${edge.to}`);

  assert.deepEqual(edges, ["build>unit", "build>integration", "unit>package", "integration>package", "package>deploy"]);
});

test("routes a skipping dependency below the cards between", () => {
  const graph = layout([{ name: "a", needs: [] }, { name: "b", needs: ["a"] }, { name: "c", needs: ["a", "b"] }], 1200);

  assert.ok(graph.height > CARD_HEIGHT);
});

test("keeps a long pipeline readable and scrollable", () => {
  const chain = Array.from({ length: 100 }, (_, index) => ({ name: `s${index}`, needs: index ? [`s${index - 1}`] : [] }));
  const graph = layout(chain, 1200);

  assert.equal(graph.cardWidth, 200);
  assert.ok(graph.width > 20000);
});

test("draws the card of a stage of the server", () => {
  const [plain] = drafted([STAGE]);
  const [named] = drafted([{ ...STAGE, label: "Run Tests (22)", summary: "3 steps" }]);

  assert.deepEqual([plain.title, plain.text, plain.details, plain.shards], ["test", "$ npm test", ["node:22", "docker"], 2]);
  assert.deepEqual([named.title, named.text], ["Run Tests (22)", "3 steps"]);
  assert.deepEqual(splitTitle(named.title), { name: "Run Tests", values: "22" });
});

test("sends the stages unchanged in one request", async (context) => {
  const sent: { path: string; body: { stages: NewStage[] } }[] = [];

  serve(context, async (path, init) => {
    sent.push({ path, body: JSON.parse(String(init.body)) });

    return Response.json({ id: "wf-1" });
  });

  assert.equal(await runWorkflow([STAGE]), "wf-1");
  assert.deepEqual(sent, [{ path: "/v1/workflows", body: { stages: [STAGE] } }]);
});

test("asks the server with only what was filled in", async (context) => {
  const sent: { path: string; body: unknown }[] = [];

  serve(context, async (path, init) => {
    sent.push({ path, body: JSON.parse(String(init.body)) });

    return Response.json(translation());
  });

  assert.deepEqual(translationRequest("a", "", {}), { text: "a" });
  assert.deepEqual(translationRequest("a", "owner/name#main", { tag: "v1" }), { text: "a", repository: "owner/name", ref: "main", inputs: { tag: "v1" } });
  assert.deepEqual((await ask("a")).answer, translation());
  assert.deepEqual(sent, [{ path: "/v1/workflows/translate", body: { text: "a" } }]);
});

test("ignores the answer for an earlier text and aborts its request", async (context) => {
  const pending: { signal: AbortSignal; answer: () => void }[] = [];
  const answers: string[] = [];

  serve(context, (_, init) => {
    const { text } = JSON.parse(String(init.body));

    return new Promise((resolve) => pending.push({ signal: init.signal!, answer: () => resolve(Response.json(translation({ sources: [text] }))) }));
  });

  const start = (text: string) => translateLater({ text }, 0, (answer) => answers.push(...answer.sources), assert.fail);
  const cancel = start("old");

  while (!pending.length) {
    await setImmediate();
  }

  cancel();
  start("new");

  while (pending.length < 2) {
    await setImmediate();
  }

  pending[1].answer();
  pending[0].answer();

  while (!answers.length) {
    await setImmediate();
  }

  await setImmediate();

  assert.equal(pending[0].signal.aborted, true);
  assert.deepEqual(answers, ["new"]);
});

test("gives the problem of the file as an answer", async (context) => {
  serve(context, async () => Response.json(translation({ stages: [], problem: { message: "no steps", line: 3, column: 5 } })));

  const { answer, failure } = await ask("jobs:");

  assert.equal(failure, undefined);
  assert.equal(describe(answer!.problem!), "Line 3, column 5: no steps");
});

test("says that an old server cannot translate", async (context) => {
  for (const status of [404, 405]) {
    serve(context, async () => new Response("", { status }));

    assert.equal((await ask("a")).failure, "This server cannot translate pipelines. Update it to the version of this page.");
  }
});

test("reports a failed call apart from the file", async (context) => {
  serve(context, async () => new Response("synapse server unreachable", { status: 503 }));

  assert.equal((await ask("a")).failure, "The pipeline could not be checked: synapse server unreachable");
});

test("reads the repository and the ref from one field", () => {
  assert.deepEqual(splitSource(" owner/name#feature/x "), { repository: "owner/name", ref: "feature/x" });
  assert.deepEqual(splitSource("git@github.com:owner/name.git"), { repository: "git@github.com:owner/name.git", ref: "" });
  assert.equal(joinSource("owner/name", "main"), "owner/name#main");
});
