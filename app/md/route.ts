import { llms, markdown } from "@/lib/agents";
import { loadIndex } from "@/lib/docs-server";

export const dynamic = "force-static";

export const GET = () => markdown(llms(loadIndex()));
