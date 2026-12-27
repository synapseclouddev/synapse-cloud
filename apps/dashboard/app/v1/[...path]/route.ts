import type { NextRequest } from "next/server";

import { server } from "@/lib/server";
import { visitor, VISITOR } from "@/lib/visitor";

export const dynamic = "force-dynamic";

const FORWARDED = ["authorization", "content-type", "content-length"];

async function proxy(request: NextRequest) {
  const headers = new Headers();

  for (const name of FORWARDED) {
    const value = request.headers.get(name);

    if (value) {
      headers.set(name, value);
    }
  }

  const address = visitor(request.headers);

  if (address) {
    headers.set(VISITOR, address);
  }

  const { pathname, search } = request.nextUrl;

  try {
    const response = await fetch(`${server()}${pathname}${search}`, {
      method: request.method,
      headers,
      body: request.body,
      signal: request.signal,
      cache: "no-store",
      duplex: "half",
    } as RequestInit);

    return new Response(response.body, {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") ?? "application/octet-stream" },
    });
  } catch {
    return Response.json({ detail: "synapse server unreachable" }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST, proxy as PUT };
