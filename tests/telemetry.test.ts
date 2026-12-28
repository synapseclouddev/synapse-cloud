import assert from "node:assert/strict";
import { test } from "node:test";

import * as Sentry from "@sentry/nextjs";

import { Failed } from "@/lib/api";
import { cleanEvent, cleanPath, cleanText, options, withoutSessions } from "@/lib/telemetry";

const secrets = /syn_admin|hunter2|someone@|203\.0\.113|rm -rf|hal9000|recovery-code/;

test("removes identifiers, queries and fragments from paths", () => {
  assert.equal(cleanPath("https://app.example.com/dashboard/reset#recovery-code"), "/dashboard/reset");
  assert.equal(cleanPath("/v1/nodes/hal9000/revoke?x=1"), "/v1/nodes/:id/revoke");
  assert.equal(cleanPath("/v1/tasks/12/outputs/hal9000.txt"), "/v1/tasks/:id/outputs/:id");
  assert.equal(cleanPath("/v1/[...path]"), "/v1/[...path]");
});

test("removes personal data and quoted text from messages", () => {
  const text = 'failed for someone@example.com at 203.0.113.7 with syn_admin_abc123 running "rm -rf /"\nhunter2';

  assert.doesNotMatch(cleanText(text), secrets);
  assert.equal(cleanText("Cannot read properties of undefined (reading 'name')"), "Cannot read properties of undefined (reading 'name')");
});

test("drops the text of an answer of the server", () => {
  const event = cleanEvent({ exception: { values: [{ type: "Error", value: "hal9000 runs rm -rf" }] } }, { originalException: new Failed("hal9000 runs rm -rf", 409) });

  assert.equal(event.exception?.values?.[0].value, "request failed with 409");
});

test("sends nothing but errors and traces without the data of the request", async () => {
  const sent: string[] = [];

  Sentry.init({
    ...options("https://public@o1.ingest.sentry.io/1"),
    tracesSampleRate: 1,
    integrations: (defaults) => [...withoutSessions(defaults), Sentry.httpIntegration({ sessions: false })],
    transport: () => ({
      send: async (envelope: unknown) => {
        sent.push(JSON.stringify(envelope));

        return {};
      },
      flush: async () => true,
    }),
  });

  Sentry.setUser({ email: "someone@example.com", ip_address: "203.0.113.7" });
  Sentry.addBreadcrumb({ message: "rm -rf" });

  Sentry.withScope((scope) => {
    scope.setExtra("log", "hunter2");
    scope.setSDKProcessingMetadata({ normalizedRequest: { url: "https://app.example.com/v1/tasks?t=syn_admin_abc123", headers: { authorization: "Bearer syn_admin_abc123" }, data: "rm -rf" } });
    Sentry.captureException(new Error('no machine "hal9000"'));
  });

  Sentry.startSpan({ name: "GET /v1/nodes/hal9000", op: "http.server", attributes: { "client.address": "203.0.113.7", "url.full": "https://x/v1/nodes/hal9000" } }, () => {});

  await Sentry.flush(2000);
  await Sentry.close();

  const kinds = sent.map((envelope) => JSON.parse(envelope)[1][0][0].type);

  assert.deepEqual(kinds.toSorted(), ["event", "transaction"]);
  assert.doesNotMatch(sent.join(), secrets);
});
