import assert from "node:assert/strict";
import { test } from "node:test";

import { absoluteLinks, card, llms } from "@/lib/agents";

test("lists every documentation page", () => {
  const text = llms({ title: "Docs", source: "", groups: [{ title: "Start", pages: [{ slug: "getting-started", title: "Getting started" }] }] });

  assert.match(text, /^# Synapse\n/);
  assert.match(text, /\[Getting started\]\(https:\/\/app\.synapsecloud\.dev\/docs\/getting-started\)/);
});

test("makes the links between pages absolute", () => {
  assert.equal(absoluteLinks("[a](security.md#keys) [b](https://x.dev/y.md)"), "[a](https://app.synapsecloud.dev/docs/security#keys) [b](https://x.dev/y.md)");
});

test("describes the hosted MCP server", () => {
  assert.deepEqual(card("1.0.0").transport, { type: "streamable-http", endpoint: "https://mcp.synapsecloud.dev/mcp" });
});
