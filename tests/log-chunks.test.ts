import assert from "node:assert/strict";
import { test } from "node:test";

import { KEPT, merge } from "@/features/jobs/log-chunks";

const chunk = (start: number, text: string) => ({ start, end: start + text.length, first: 0, text });

test("appends the new part of the log", () => {
  assert.deepEqual(merge([chunk(0, "abcd")], chunk(2, "cdef")), [{ ...chunk(0, "ab"), end: 2 }, chunk(2, "cdef")]);
});

test("keeps the chunks when nothing is new", () => {
  const chunks = [chunk(0, "abcd")];

  assert.equal(merge(chunks, chunk(2, "cd")), chunks);
});

test("starts again when there is a gap", () => {
  assert.deepEqual(merge([chunk(0, "ab")], chunk(10, "kl")), [chunk(10, "kl")]);
});

test("drops the oldest chunks above the kept size", () => {
  const big = "x".repeat(KEPT);

  assert.deepEqual(merge([chunk(0, big)], chunk(KEPT, "more")), [chunk(KEPT, "more")]);
});
