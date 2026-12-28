import { SITE } from "@/lib/docs";

export const dynamic = "force-static";

const robots = `User-Agent: *
Content-Signal: search=yes, ai-input=yes
Allow: /

Sitemap: ${SITE}/sitemap.xml
`;

export const GET = () => new Response(robots, { headers: { "content-type": "text/plain; charset=utf-8" } });
