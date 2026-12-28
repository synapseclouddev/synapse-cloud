import { absoluteLinks, markdown } from "@/lib/agents";
import { pagesOf } from "@/lib/docs";
import { loadDoc, loadIndex } from "@/lib/docs-server";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => pagesOf(loadIndex()).map(({ slug }) => ({ slug }));

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  return markdown(absoluteLinks(loadDoc((await params).slug)));
}
