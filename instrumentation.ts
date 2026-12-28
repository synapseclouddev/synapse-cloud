import * as Sentry from "@sentry/nextjs";

import { options, withoutSessions } from "@/lib/telemetry";

export function register() {
  const dsn = process.env.SENTRY_DSN;

  if (process.env.NEXT_RUNTIME !== "nodejs" || !dsn) {
    return;
  }

  Sentry.init({
    ...options(dsn),
    integrations: (defaults) => [...withoutSessions(defaults), Sentry.httpIntegration({ sessions: false })],
  });
}

export const onRequestError = Sentry.captureRequestError;
