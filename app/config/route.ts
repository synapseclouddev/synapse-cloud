import { server } from "@/lib/server";

export const dynamic = "force-dynamic";

export const GET = () => Response.json({ server: server(), sentry: process.env.SENTRY_DSN || undefined });
