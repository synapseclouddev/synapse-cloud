import { llms } from "@/lib/agents";
import { loadIndex } from "@/lib/docs-server";

export const dynamic = "force-static";

export const GET = () => new Response(llms(loadIndex()), { headers: { "content-type": "text/plain; charset=utf-8" } });
