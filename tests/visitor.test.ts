import assert from "node:assert/strict";
import { test } from "node:test";

import { visitor } from "@/lib/visitor";

test("the visitor is the last address, which the proxy wrote", () => {
  assert.equal(visitor(new Headers({ "x-forwarded-for": "9.9.9.9, 1.1.1.1" })), "1.1.1.1");
  assert.equal(visitor(new Headers({ "x-forwarded-for": "2600::1" })), "2600::1");
  assert.equal(visitor(new Headers({ "x-synapse-visitor": "1.1.1.1" })), "");
});
