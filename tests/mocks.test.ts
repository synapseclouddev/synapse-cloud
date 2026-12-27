import assert from "node:assert/strict";
import { test } from "node:test";

import { samplePipeline } from "@/features/mocks/pipeline";

test("the pipeline of the website translates, with each stage in its place", async () => {
  const { stages, sources } = await samplePipeline();

  assert.deepEqual(
    stages.map(({ title, state }) => [title, state]),
    [["lint", "done"], ["test (22)", "done"], ["test (24)", "running"], ["build", "waiting"]],
  );

  assert.deepEqual(sources, ["Node.js, from nodejs.org", "the container image node:24"]);
});
