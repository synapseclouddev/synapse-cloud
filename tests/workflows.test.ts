import assert from "node:assert/strict";
import { test } from "node:test";

import { joinSource, splitSource, splitTitle } from "@/features/workflows/card";
import { CARD_HEIGHT, columns, layout } from "@/features/workflows/graph";
import { check, describe } from "@/features/workflows/validate";
import type { NewStage } from "@/lib/api";
import { runWorkflow } from "@/lib/jobs";

import { plan } from "./support";

const job = (needs = "") => `\n    ${needs ? `needs: ${needs}\n    ` : ""}steps:\n      - run: echo ok`;

const PARALLEL = `jobs:
  build:${job()}
  unit:${job("build")}
  integration:${job("build")}
  package:${job("[unit, integration]")}
  deploy:${job("package")}
`;

const nodes = (text: string) => check(text).plan.stages.map(([name, stage]) => ({ name, needs: stage.needs }));

test("groups parallel stages in one column", () => {
  assert.deepEqual(columns(nodes(PARALLEL)), [["build"], ["unit", "integration"], ["package"], ["deploy"]]);
});

test("draws one edge per dependency and nothing else", () => {
  const edges = layout(nodes(PARALLEL), 1600).edges.map((edge) => `${edge.from}>${edge.to}`);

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

test("reports the line of an unknown dependency", () => {
  const { problem } = check(`jobs:\n  test:${job("compile")}\n`);

  assert.equal(describe(problem!), 'Line 3, column 12: Stage "test" depends on unknown stage "compile".');
});

test("reports the position of broken YAML", () => {
  const { problem } = check("jobs:\n  build:\n    steps: [\n");

  assert.ok(problem?.line);
});

test("reads the retries of a stage", () => {
  const text = (retries: string) => `jobs:\n  a:\n    retries: ${retries}\n    steps:\n      - run: echo\n`;

  assert.equal(check(text("2")).plan.stages[0][1].retries, 2);
  assert.match(check(text("11")).problem!.message, /retries/);
});

test("reads the CPUs of a stage", () => {
  const text = (cpu: string) => `jobs:\n  a:\n    cpu: ${cpu}\n    steps:\n      - run: echo\n`;

  assert.equal(check(text("1.5")).plan.stages[0][1].cpus, 1.5);
  assert.match(check(text("lots")).problem!.message, /invalid cpu/);
});

test("sends the whole workflow in one request", async (context) => {
  const sent: { path: string; body: { stages: NewStage[] } }[] = [];

  Object.assign(globalThis, { localStorage: { getItem: () => "token" } });
  context.mock.method(globalThis, "fetch", async (path: string, init: RequestInit) => {
    sent.push({ path, body: JSON.parse(String(init.body)) });

    return Response.json({ id: "wf-1" });
  });

  const { stages } = check(`jobs:\n  build:${job()}\n  test:\n    needs: build\n    image: node:22\n    shards: 2\n    retries: 1\n    cpu: 0.5\n    avoid: on-battery\n    tolerates: [gpu]\n    steps:\n      - run: npm test\n`).plan;

  assert.equal(await runWorkflow(stages), "wf-1");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].path, "/v1/workflows");
  assert.deepEqual(sent[0].body.stages[1], {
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
  });
});

test("rejects cycles, missing steps and bad shard counts", () => {
  assert.match(check(`jobs:\n  a:${job("b")}\n  b:${job("a")}\n`).problem!.message, /cycle/);
  assert.match(check("jobs:\n  a:\n    image: alpine\n").problem!.message, /no steps/);
  assert.match(check(`jobs:\n  a:\n    shards: many\n    steps:\n      - run: echo\n`).problem!.message, /shards/);
});

const github = (steps: string, extra = "") => `on: push\njobs:\n  test:\n${extra}    runs-on: ubuntu-latest\n    steps:\n${steps}`;

test("asks for the repository only when the pipeline needs the code", async () => {
  const needs = async (text: string) => (await plan(text)).checkout;

  assert.equal(await needs(github("      - run: echo ok\n")), false);
  assert.equal(await needs(github("      - uses: actions/checkout@v4\n")), true);
  assert.equal(await needs(github("      - uses: actions/checkout@v4\n        with:\n          repository: a/b\n")), false);
  assert.equal(await needs(github("      - uses: ./.github/actions/setup\n")), true);
  assert.equal(await needs("pipeline {\n  agent any\n  stages { stage('a') { steps { sh 'make' } } }\n}\n"), true);
  assert.equal(await needs("pipeline {\n  agent none\n  stages { stage('a') { steps { echo 'ok' } } }\n}\n"), false);
});

test("tells the jobs of a matrix apart by their values", async () => {
  const matrix = '    name: Run Tests\n    strategy:\n      matrix:\n        python: ["3.12", "3.13"]\n';
  const { stages } = await plan(github("      - run: echo ok\n", matrix));

  assert.deepEqual(
    stages.map(([, stage]) => splitTitle(stage.label!)),
    [
      { name: "Run Tests", values: "3.12" },
      { name: "Run Tests", values: "3.13" },
    ],
  );
});

test("reads the repository and the ref from one field", () => {
  assert.deepEqual(splitSource(" owner/name#feature/x "), { repository: "owner/name", ref: "feature/x" });
  assert.deepEqual(splitSource("git@github.com:owner/name.git"), { repository: "git@github.com:owner/name.git", ref: "" });
  assert.equal(joinSource("owner/name", "main"), "owner/name#main");
});
