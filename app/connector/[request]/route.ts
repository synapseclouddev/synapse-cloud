import { readRequest, validRequest } from "@/lib/connector";
import { connector } from "@/lib/server";

export const dynamic = "force-dynamic";

const TIMEOUT = 10_000;

const refuse = (detail: string, status: number) => new Response(detail, { status });

export async function GET(_: Request, { params }: { params: Promise<{ request: string }> }) {
  const { request } = await params;
  const address = connector();

  if (!address) {
    return refuse("this dashboard has no connector: set SYNAPSE_MCP to its address", 404);
  }

  if (!validRequest(request)) {
    return refuse("this request is not valid: start again from the application", 404);
  }

  try {
    const response = await fetch(`${address}/connect/${request}`, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT),
    });

    if (!response.ok) {
      return refuse("this request was used or is too old: start again from the application", 404);
    }

    const found = readRequest(await response.json(), address);

    return found ? Response.json(found, { headers: { "cache-control": "no-store" } }) : refuse("the connector gave a wrong answer", 502);
  } catch {
    return refuse("the connector cannot be reached", 502);
  }
}
