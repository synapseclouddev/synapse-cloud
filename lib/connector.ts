export interface ConnectRequest {
  application: string;
  returnsTo: string;
  secret: string;
  connector: string;
}

const REQUEST = /^[0-9a-f]{32}$/;
const DIGEST = /^[0-9a-f]{64}$/;

export const validRequest = (value: string) => REQUEST.test(value);

/** Reads what the connector says about a request, or nothing when it does not say all of it. */
export function readRequest(answer: unknown, connector: string): ConnectRequest | null {
  const { application, returns_to: returnsTo, secret_sha256: secret } = (answer ?? {}) as Record<string, unknown>;

  if (typeof application !== "string" || typeof returnsTo !== "string" || typeof secret !== "string") {
    return null;
  }

  if (!application || !returnsTo || !DIGEST.test(secret)) {
    return null;
  }

  return { application: application.slice(0, 100), returnsTo: returnsTo.slice(0, 253), secret, connector };
}

/** Where the browser goes back to, always at the connector of this dashboard. */
export function answerAddress(connector: string, request: string, code: string) {
  const query = new URLSearchParams(code ? { request, code } : { request });

  return `${connector}/connected?${query}`;
}

export const local = (host: string) => host === "localhost" || host === "[::1]" || host === "::1" || host.startsWith("127.");
