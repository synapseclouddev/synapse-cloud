import { JSDOM } from "jsdom";
import { act, createElement, type FunctionComponent } from "react";

import type { Node } from "@/lib/api";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://app.example.com/dashboard/nodes", pretendToBeVisual: true });
const { window } = dom;

Object.assign(globalThis, {
  window,
  document: window.document,
  localStorage: window.localStorage,
  HTMLElement: window.HTMLElement,
  IS_REACT_ACT_ENVIRONMENT: true,
});

const { createRoot } = await import("react-dom/client");
const { ClusterProvider } = await import("@/lib/cluster");

export const machine = (name: string, change: Partial<Node> = {}): Node => ({
  agent_id: name,
  name,
  os: "linux",
  arch: "x86_64",
  cpus: 8,
  memory_mb: 16384,
  state: "online",
  running: 0,
  completed: 3,
  last_seen_secs: 1,
  shell: true,
  labels: ["linux"],
  drained: false,
  limits: {},
  tools: [{ name: "git", version: "2.50" }],
  key: name,
  usage: { cpu_percent: 40, memory_used_mb: 4096, memory_total_mb: 16384, disk_free_mb: 2048, disk_total_mb: 4096, slots: 4 },
  history: [
    { cpu_percent: 10, memory_used_mb: 4096 },
    { cpu_percent: 40, memory_used_mb: 4096 },
  ],
  ...change,
});

/** Replaces each text node by a copy inside an element, as page translators and other extensions do. */
export function rewriteText() {
  const { document, NodeFilter } = window;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];

  while (walker.nextNode()) {
    texts.push(walker.currentNode as Text);
  }

  for (const text of texts.filter((node) => node.parentElement?.tagName !== "FONT")) {
    const copy = document.createElement("font");

    copy.textContent = text.data;
    text.replaceWith(copy);
  }
}

export async function mount(view: FunctionComponent, token: string, rewritten: boolean) {
  const { document } = window;
  const place = document.body.appendChild(document.createElement("div"));
  const failures: unknown[] = [];
  const settle = async (milliseconds = 20) => {
    await act(() => new Promise((resolve) => setTimeout(resolve, milliseconds)));

    if (rewritten) {
      rewriteText();
    }
  };

  window.localStorage.setItem("synapse-token", token);

  const root = createRoot(place, { onUncaughtError: (failure) => failures.push(failure) });

  await act(async () => root.render(createElement(ClusterProvider, null, createElement(view))));
  await settle();

  const buttons = (label: string, within: ParentNode) => [...within.querySelectorAll("button")].filter((button) => button.textContent === label);

  return {
    failures,
    settle,
    text: () => document.body.textContent ?? "",
    dialog: () => document.querySelector("[role=dialog]"),
    click: async (label: string, within: ParentNode | null = document, index = 0) => {
      const button = within && buttons(label, within)[index];

      if (!button) {
        throw new Error(`no button ${label}`);
      }

      await act(async () => button.click());
      await settle();
    },
    close: async () => {
      await act(async () => root.unmount());
      place.remove();
    },
  };
}

export async function open(view: FunctionComponent, nodes: Node[], rewritten: boolean) {
  const cluster = { nodes, refusal: "" };

  globalThis.fetch = async (input, init) => {
    const path = String(input);

    if (init?.method !== "POST") {
      return Response.json(cluster.nodes);
    }

    if (cluster.refusal) {
      return new Response(cluster.refusal, { status: 409 });
    }

    const [, key, action] = /\/v1\/nodes\/([^/]+)\/(\w+)$/.exec(path) ?? [];

    cluster.nodes =
      action === "revoke"
        ? cluster.nodes.filter((node) => node.key !== key)
        : cluster.nodes.map((node) => (node.key === key ? { ...node, drained: action === "drain" } : node));

    return new Response();
  };

  return { cluster, ...(await mount(view, "syn_admin_test", rewritten)) };
}
