import { readFileSync } from "node:fs";
import path from "node:path";
import { REPO, type DocIndex } from "@/lib/docs";

const DIR = path.resolve(process.cwd(), process.env.DOCS_DIR ?? "../../../synapse/docs");

const MOVED = [
  ["https://github.com/actionplatform/synapse", REPO],
  ["ghcr.io/actionplatform/synapse", "ghcr.io/synapseclouddev/synapse"],
  ["synapse-server.actionplatform.io", "server.synapsecloud.dev"],
  ["synapse.actionplatform.io", "app.synapsecloud.dev"],
];

export function loadIndex(): DocIndex {
  return JSON.parse(readFileSync(path.join(DIR, "index.json"), "utf8"));
}

export function loadDoc(slug: string): string {
  const source = readFileSync(path.join(DIR, `${slug}.md`), "utf8");

  return MOVED.reduce((text, [from, to]) => text.replaceAll(from, to), source);
}
