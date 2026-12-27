import assert from "node:assert/strict";
import { test } from "node:test";

import { DESTINATIONS, pageActive } from "@/components/layout/nav";
import { resolveLink } from "@/lib/docs";

test("keeps every page of the dashboard under /dashboard", () => {
  for (const { href } of DESTINATIONS) {
    assert.match(href, /^\/dashboard\/[a-z]+$/);
    assert.ok(pageActive(`${href}/`, href));
  }
});

test("links between documents stay in the documentation", () => {
  assert.deepEqual(resolveLink("security.md#tokens"), { kind: "doc", slug: "security", hash: "#tokens" });
  assert.equal(resolveLink("../README.md").kind, "repo");
});
