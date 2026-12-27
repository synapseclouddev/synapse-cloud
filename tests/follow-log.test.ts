import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";

import { followLog, PAUSE } from "@/features/jobs/follow-log";
import type { LogChunk } from "@/lib/api";

const chunk = (end: number): LogChunk => ({ start: 0, end, first: 0, text: "x".repeat(end) });

const settle = async () => {
  for (let turn = 0; turn < 10; turn += 1) {
    await Promise.resolve();
  }
};

function open(context: TestContext) {
  context.mock.timers.enable({ apis: ["setTimeout", "Date"] });

  const calls: { path: string; signal: AbortSignal; answer: (end: number) => Promise<void>; refuse: () => Promise<void> }[] = [];
  const ends: number[] = [];
  const failures: string[] = [];
  const page = { hidden: false };

  const follower = followLog({
    path: "/log",
    hidden: () => page.hidden,
    accept: (tail) => ends.push(tail.end),
    fail: (reason) => failures.push(reason.message),
    read: (path, signal) =>
      new Promise((resolve, reject) => {
        calls.push({
          path,
          signal,
          answer: async (end) => {
            resolve(chunk(end));
            await settle();
          },
          refuse: async () => {
            reject(new Error("no server"));
            await settle();
          },
        });
      }),
  });

  const pass = async (ms: number) => {
    context.mock.timers.tick(ms);
    await settle();
  };

  context.after(() => follower.stop());

  return { calls, ends, failures, page, follower, pass };
}

test("a task that is not running is read once", async (context) => {
  const { calls, ends, pass } = open(context);

  await calls[0].answer(5);
  await pass(10 * PAUSE);

  assert.deepEqual(calls.map((call) => call.path), ["/log"]);
  assert.deepEqual(ends, [5]);
});

test("new output is asked for again at once, from where the log ended", async (context) => {
  const { calls, ends, follower, pass } = open(context);

  follower.follow(true);

  await calls[0].answer(5);
  await pass(0);
  await calls[1].answer(9);
  await pass(0);

  assert.deepEqual(calls.map((call) => call.path), ["/log", "/log?after=5&wait=20", "/log?after=9&wait=20"]);
  assert.deepEqual(ends, [5, 9]);
});

test("a server that does not wait is asked at the old pace", async (context) => {
  const { calls, follower, pass } = open(context);

  follower.follow(true);

  await calls[0].answer(5);
  await pass(0);
  await calls[1].answer(5);
  await pass(PAUSE - 1);

  assert.equal(calls.length, 2);

  await pass(1);

  assert.equal(calls.length, 3);
});

test("a wait that ends without output is renewed at once", async (context) => {
  const { calls, follower, pass } = open(context);

  follower.follow(true);

  await calls[0].answer(5);
  await pass(0);
  await pass(20_000);
  await calls[1].answer(5);
  await pass(0);

  assert.equal(calls.length, 3);
});

test("the end of the task drops the wait and reads the final log", async (context) => {
  const { calls, ends, follower, pass } = open(context);

  follower.follow(true);

  await calls[0].answer(5);
  await pass(0);

  follower.follow(false);

  assert.equal(calls[1].signal.aborted, true);
  assert.equal(calls[2].path, "/log");

  await calls[1].answer(6);
  await calls[2].answer(7);
  await pass(10 * PAUSE);

  assert.deepEqual(ends, [5, 7]);
  assert.equal(calls.length, 3);
});

test("a task that ends during the first read is read again", async (context) => {
  const { calls, ends, follower, pass } = open(context);

  follower.follow(true);
  follower.follow(false);

  await calls[0].answer(5);
  await pass(PAUSE);
  await calls[1].answer(8);
  await pass(10 * PAUSE);

  assert.deepEqual(ends, [5, 8]);
  assert.equal(calls.length, 2);
});

test("a failure is reported and tried again after a pause", async (context) => {
  const { calls, failures, follower, pass } = open(context);

  follower.follow(true);

  await calls[0].refuse();
  await pass(PAUSE);

  assert.deepEqual(failures, ["no server"]);
  assert.equal(calls.length, 2);
});

test("a hidden page asks for nothing until it is shown", async (context) => {
  const { calls, follower, page, pass } = open(context);

  follower.follow(true);
  page.hidden = true;

  await calls[0].answer(5);
  await pass(0);
  await pass(5 * PAUSE);

  assert.equal(calls.length, 1);

  page.hidden = false;
  await pass(PAUSE);

  assert.equal(calls.length, 2);
});
