"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    Sentry.captureException(error);
  }, [error]);

  const details = [`${error.name}: ${error.message}`, error.stack, error.digest && `digest ${error.digest}`].filter(Boolean).join("\n");

  return (
    <main role="alert" className="mx-auto max-w-2xl space-y-4 px-4 py-10">
      <h1 className="text-[26px] leading-8 font-semibold">This screen failed</h1>

      <p className="text-sm text-secondary">Your cluster keeps running. Try again, and if it fails once more, report the text below.</p>

      <pre className="max-h-64 overflow-auto rounded-lg border border-border bg-input p-4 font-mono text-xs leading-5 whitespace-pre-wrap text-status-bad">{details}</pre>

      <div className="flex gap-2">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Reload the page
        </Button>
      </div>
    </main>
  );
}
