import assert from "node:assert/strict";
import { test } from "node:test";

import { NodesView } from "@/features/nodes/view";
import { api } from "@/lib/api";
import { runCommand } from "@/lib/jobs";

import { mount } from "./screen";
import { startServer, until } from "./server";

const binary = process.env.SYNAPSE_BIN ?? "";
const task = { command: "sleep 60", shards: 1, runsOn: ["node:desktop"], image: "", memoryMb: 0, timeoutSecs: 600 };

for (const others of [["laptop"], []]) {
  for (const rewritten of [false, true]) {
    const left = others.length ? "another machine" : "no machine";
    const page = rewritten ? "on a page with its text rewritten" : "on an untouched page";
    const options = { skip: !binary && "needs SYNAPSE_BIN", timeout: 120_000 };

    test(`a real server revokes a machine that runs a task and leaves ${left}, ${page}`, options, async (context) => {
      const server = await startServer(binary);
      const network = globalThis.fetch;

      context.after(async () => {
        globalThis.fetch = network;
        await server.stop();
      });

      globalThis.fetch = (input, init) => network(new URL(String(input), server.url), init);

      const agent = server.agent("desktop");

      others.forEach((name) => server.agent(name));

      const screen = await mount(NodesView, server.admin, rewritten);

      context.after(screen.close);

      const names = async () => (await api.nodes()).map((node) => node.name);

      await until("the machines", async () => (await names()).length === others.length + 1);
      await runCommand(task);
      await until("the running task and the usage", async () => {
        const node = (await api.nodes()).find(({ name }) => name === "desktop");

        return node?.running === 1 && !!node.usage && (node.history?.length ?? 0) > 1;
      });
      await screen.settle(1200);

      assert.match(screen.text(), /desktop/);
      assert.match(screen.text(), /busy/);

      await screen.click("Revoke", undefined, (await names()).indexOf("desktop"));
      assert.match(screen.dialog()?.textContent ?? "", /Revoke desktop\?/);

      await screen.click("Revoke", screen.dialog());

      for (let polls = 0; polls < 4; polls++) {
        await screen.settle(1100);
        assert.deepEqual(screen.failures, []);
      }

      assert.equal(screen.dialog(), null);
      assert.deepEqual(await names(), others);
      assert.doesNotMatch(screen.text(), /desktop/);
      assert.match(screen.text(), others.length ? /laptop/ : /No machine yet/);
      await until("the agent to stop", () => agent.exitCode !== null);
    });
  }
}
