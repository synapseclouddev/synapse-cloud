import assert from "node:assert/strict";
import { test } from "node:test";

import { read, summary, write } from "@/features/nodes/limits";

const SAO_PAULO = 180;
const KOLKATA = -330;

test("hours are kept in UTC and shown in the time of the browser", () => {
  const form = { cores: "", gigabytes: "", timed: true, from: "22:00", to: "06:30" };

  assert.deepEqual(write(form, SAO_PAULO), { hours: { from: 60, to: 570 } });
  assert.deepEqual(write(form, KOLKATA), { hours: { from: 990, to: 60 } });
  assert.deepEqual(read(write(form, SAO_PAULO), SAO_PAULO), form);
  assert.deepEqual(read(write(form, KOLKATA), KOLKATA), form);
});

test("an empty field is no limit", () => {
  const form = { cores: "1.5", gigabytes: "", timed: false, from: "22:00", to: "06:00" };

  assert.deepEqual(write(form, 0), { cpu_millis: 1500 });
  assert.deepEqual(write({ ...form, cores: "", gigabytes: "0.5" }, 0), { memory_mb: 512 });
  assert.deepEqual(write({ ...form, cores: "" }, 0), {});
});

test("the summary names only what is limited", () => {
  assert.equal(summary({}, 0), "");
  assert.equal(summary({ cpu_millis: 1000 }, 0), "1 core");
  assert.equal(summary({ cpu_millis: 2500, memory_mb: 4096, hours: { from: 60, to: 540 } }, SAO_PAULO), "2.5 cores · 4 GB · 22:00 to 06:00");
});
