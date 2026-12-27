import assert from "node:assert/strict";
import { test } from "node:test";

import { installChoices, underway } from "@/features/nodes/tools";
import type { Node } from "@/lib/api";

const node = (rest: Partial<Node>) => rest as Node;

test("offers only the tools the machine lacks", () => {
  const found = node({ tools: [{ name: "go", version: "1.24.2" }], installable: ["git", "go"] });

  assert.deepEqual(installChoices(found), ["git"]);
  assert.deepEqual(installChoices(node({})), []);
});

test("forgets an installation that never ended", () => {
  const asked = node({ installs: [{ id: "1", tool: "go", state: "running", requested_by: "the owner", requested_ms: 0, log: "" }] });

  assert.equal(underway(asked, 1000), true);
  assert.equal(underway(asked, 31 * 60 * 1000), false);
});
