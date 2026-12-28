import { pagesOf, REPO, SITE, type DocIndex } from "@/lib/docs";

export const MCP = "https://mcp.synapsecloud.dev/mcp";

export function llms(index: DocIndex) {
  const pages = pagesOf(index).map(({ slug, title, description }) => `- [${title}](${SITE}/docs/${slug})${description ? `: ${description}` : ""}`);

  return `# Synapse

> Open source compute cluster for the computers you own. Run commands, containers, WebAssembly and workflows on Linux, macOS, Windows and Android.

Synapse is early-stage software. Shell commands run without a sandbox, with the permissions of the agent's user.

Each documentation page is also served as Markdown to a request with \`Accept: text/markdown\`.

## Documentation

${pages.join("\n")}

## Links

- [Web app](${SITE}/dashboard)
- [Source code](${REPO}), Apache License 2.0
- [MCP server](https://github.com/synapseclouddev/synapse-mcp): the hosted endpoint is ${MCP}
- [Privacy Policy](${SITE}/privacy)
- [Terms of Use](${SITE}/terms)
`;
}

export const absoluteLinks = (source: string) => source.replace(/\]\((?:\.\/)?([a-z0-9_-]+)\.md(#[^)]*)?\)/gi, (_, slug, hash = "") => `](${SITE}/docs/${slug}${hash})`);

export const markdown = (text: string) => new Response(text, { headers: { "content-type": "text/markdown; charset=utf-8" } });

export const card = (version: string) => ({
  serverInfo: { name: "synapse", title: "Synapse", version },
  transport: { type: "streamable-http", endpoint: MCP },
  capabilities: { tools: {} },
});
