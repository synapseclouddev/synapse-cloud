export function report(error: unknown) {
  import("@sentry/nextjs").then((sentry) => sentry.captureException(error)).catch(() => {});
}
