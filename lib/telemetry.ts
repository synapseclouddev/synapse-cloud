import type { ErrorEvent, EventHint } from "@sentry/nextjs";

import { Failed, Unauthorized } from "@/lib/api";

type Event = Omit<ErrorEvent, "type"> & { type?: "transaction" };
type Span = NonNullable<Event["spans"]>[number];

const SEGMENTS = new Set(
  (
    "v1 config connector nodes tasks jobs workflows cluster sessions password modules inputs outputs drain resume revoke limits install ready " +
    "cancel translate log events end share forgot reset connect dashboard run machine docs privacy terms join"
  ).split(" "),
);

const DATA = ["sentry.op", "sentry.origin", "sentry.source", "sentry.sample_rate", "http.method", "http.request.method", "http.status_code", "http.response.status_code", "http.route", "next.route"];

export function cleanPath(value: string) {
  const path = value.replace(/[?#].*$/, "").replace(/^[a-z]+:\/\/[^/]+/i, "");
  const known = (segment: string) => !segment || SEGMENTS.has(segment) || /^\[[.\w]+\]$/.test(segment);

  return path.split("/").map((segment) => (known(segment) ? segment : ":id")).join("/") || "/";
}

const cleanName = (value: string) =>
  value
    .split(" ")
    .map((part) => (part.includes("/") ? cleanPath(part) : part))
    .join(" ");

export function cleanText(value: string) {
  return value
    .split("\n")[0]
    .replace(/\b[a-z]+:\/\/[^\s"'`)]+/gi, (url) => cleanPath(url))
    .replace(/[^\s"'`<>()]+@[^\s"'`<>()]+/g, "[email]")
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b|(?:[0-9a-f]{0,4}:){3,7}[0-9a-f]{0,4}/gi, "[address]")
    .replace(/\b(?:syn\w*_\S+|(?=[\w-]*\d)[\w-]{16,})/gi, "[secret]")
    .replace(/(["`]).*\1|'(?![\w$.]{0,40}')[^']*'/g, "[text]")
    .slice(0, 200);
}

const pick = (data: Record<string, unknown> | undefined) => Object.fromEntries(Object.entries(data ?? {}).filter(([name]) => DATA.includes(name)));

function cleanSpan(span: Span): Span {
  const named = /^(http|middleware|function)/.test(span.op ?? "");
  const description = named && span.description ? cleanName(span.description) : span.op;

  return { ...span, description, data: pick(span.data) as Span["data"] };
}

/** Keeps only what the privacy page lists, whatever the SDK collected. */
export function cleanEvent<T extends Event>(event: T, hint?: EventHint): T {
  const failure = hint?.originalException;
  const answered = failure instanceof Failed ? `request failed with ${failure.status}` : failure instanceof Unauthorized ? "request not authorized" : "";
  const { runtime, os, browser, trace } = event.contexts ?? {};

  return {
    type: event.type,
    event_id: event.event_id,
    timestamp: event.timestamp,
    start_timestamp: event.start_timestamp,
    platform: event.platform,
    level: event.level,
    environment: event.environment,
    release: event.release,
    sdk: event.sdk,
    debug_meta: event.debug_meta,
    measurements: event.measurements,
    transaction: event.transaction && cleanName(event.transaction),
    transaction_info: event.transaction_info,
    message: event.message && cleanText(event.message),
    request: event.request?.url ? { url: cleanPath(event.request.url) } : undefined,
    contexts: { runtime, os, browser, trace: trace && { ...trace, data: pick(trace.data) } },
    exception: event.exception && {
      values: event.exception.values?.map(({ type, value, mechanism, stacktrace }) => ({
        type,
        value: answered || cleanText(value ?? ""),
        mechanism: mechanism && { type: mechanism.type, handled: mechanism.handled },
        stacktrace: stacktrace && {
          frames: stacktrace.frames?.map((frame) => ({
            ...frame,
            vars: undefined,
            pre_context: undefined,
            context_line: undefined,
            post_context: undefined,
            filename: frame.filename?.replace(/[?#].*$/, ""),
            abs_path: frame.abs_path?.replace(/[?#].*$/, ""),
          })),
        },
      })),
    },
    spans: event.spans?.map(cleanSpan),
  } as unknown as T;
}

export const options = (dsn: string) => ({
  dsn,
  environment: "production",
  tracesSampleRate: 0.1,
  traceLifecycle: "static" as const,
  tracePropagationTargets: [],
  maxBreadcrumbs: 0,
  sendClientReports: false,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    stackFrameVariables: false,
  },
  beforeSend: cleanEvent,
  beforeSendTransaction: cleanEvent,
});

export const withoutSessions = <T extends { name: string }>(integrations: T[]) => integrations.filter(({ name }) => !name.endsWith("Session"));
