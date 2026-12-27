import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { NodesView } from "@/features/nodes/view";

import { machine, open } from "./screen";

const busy = machine("desktop", { state: "busy", running: 2 });
const spare = machine("laptop");
const phone = machine("phone", { os: "android", shell: false, labels: [], tools: undefined, usage: undefined, history: undefined });

let screen: Awaited<ReturnType<typeof open>>;

afterEach(() => screen.close());

for (const rewritten of [false, true]) {
  const page = rewritten ? "on a page with its text rewritten" : "on an untouched page";

  for (const [rest, nodes] of Object.entries({ "another machine": [busy, spare], "a phone without usage": [busy, phone], "no machine": [busy] })) {
    test(`a busy machine is revoked and leaves ${rest}, ${page}`, async () => {
      screen = await open(NodesView, nodes, rewritten);

      await screen.click("Revoke");
      await screen.click("Revoke", screen.dialog());

      assert.deepEqual(screen.failures, []);
      assert.equal(screen.dialog(), null);
      assert.deepEqual(screen.cluster.nodes, nodes.slice(1));
      assert.doesNotMatch(screen.text(), /desktop/);
      assert.match(screen.text(), nodes.length > 1 ? new RegExp(nodes[1].name) : /No machine yet/);
    });
  }

  test(`a refused revoke shows its reason and can be tried again, ${page}`, async () => {
    screen = await open(NodesView, [busy, spare], rewritten);
    screen.cluster.refusal = "try later";

    await screen.click("Revoke");
    await screen.click("Revoke", screen.dialog());

    assert.deepEqual(screen.failures, []);
    assert.match(screen.dialog()?.textContent ?? "", /try later/);

    screen.cluster.refusal = "";
    await screen.click("Revoke", screen.dialog());

    assert.deepEqual(screen.failures, []);
    assert.deepEqual(screen.cluster.nodes, [spare]);
  });

  test(`a machine is drained, resumed and changes what it reports, ${page}`, async () => {
    screen = await open(NodesView, [busy], rewritten);

    await screen.click("Drain");
    await screen.click("Resume");

    for (const change of [phone, { ...spare, limits: { cpu_millis: 2000 }, on_battery: true, taints: ["gpu"] }, busy]) {
      screen.cluster.nodes = [{ ...change, agent_id: busy.agent_id, key: busy.key }];
      await screen.settle(1100);
    }

    assert.deepEqual(screen.failures, []);
  });
}
