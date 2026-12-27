import type { Node } from "@/lib/api";

const GIVEN_UP_MS = 30 * 60 * 1000;

export function installChoices(node: Node) {
  const present = new Set(node.tools?.map((tool) => tool.name));

  return (node.installable ?? []).filter((name) => !present.has(name));
}

export function underway(node: Node, now = Date.now()) {
  return (node.installs ?? []).some((install) => (install.state === "pending" || install.state === "running") && now - install.requested_ms < GIVEN_UP_MS);
}
