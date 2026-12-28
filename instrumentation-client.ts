import * as Sentry from "@sentry/nextjs";

import { DESKTOP } from "@/lib/desktop";
import { options, withoutSessions } from "@/lib/telemetry";

async function start() {
  const { sentry } = (await (await fetch("/config")).json()) as { sentry?: string };

  if (!sentry) {
    return;
  }

  Sentry.init({
    ...options(sentry),
    integrations: (defaults) => [...withoutSessions(defaults), Sentry.browserTracingIntegration({ webVitals: { ignore: ["cls", "inp", "lcp"] } })],
  });
}

if (!DESKTOP) {
  start().catch(() => {});
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
