import { DESKTOP } from "@/lib/desktop";

type Sentry = typeof import("@sentry/nextjs");

let sentry: Sentry | undefined;

async function start() {
  const { sentry: dsn } = (await (await fetch("/config")).json()) as { sentry?: string };

  if (!dsn) {
    return;
  }

  const [loaded, { options, withoutSessions }] = await Promise.all([import("@sentry/nextjs"), import("@/lib/telemetry")]);

  loaded.init({
    ...options(dsn),
    integrations: (defaults) => [...withoutSessions(defaults), loaded.browserTracingIntegration({ webVitals: { ignore: ["cls", "inp", "lcp"] } })],
  });

  sentry = loaded;
}

if (!DESKTOP) {
  start().catch(() => {});
}

export const onRouterTransitionStart = (...transition: Parameters<Sentry["captureRouterTransitionStart"]>) => sentry?.captureRouterTransitionStart(...transition);
