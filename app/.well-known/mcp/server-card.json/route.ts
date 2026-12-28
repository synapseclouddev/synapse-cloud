import { card } from "@/lib/agents";

export const dynamic = "force-static";

export const GET = () => Response.json(card("0.10.0"), { headers: { "access-control-allow-origin": "*" } });
