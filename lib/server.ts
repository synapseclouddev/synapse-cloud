export const server = () => (process.env.SYNAPSE_API ?? "https://server.synapsecloud.dev").replace(/\/$/, "");
