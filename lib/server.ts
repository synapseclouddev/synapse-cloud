const CLOUD = "https://server.synapsecloud.dev";
const CLOUD_CONNECTOR = "https://mcp.synapsecloud.dev";

const address = (value: string) => value.replace(/\/+$/, "");

export const server = () => address(process.env.SYNAPSE_API || CLOUD);

/** The MCP server that people sign in to from here. Another Synapse server has none until it is set. */
export const connector = () => address(process.env.SYNAPSE_MCP || (server() === CLOUD ? CLOUD_CONNECTOR : ""));
