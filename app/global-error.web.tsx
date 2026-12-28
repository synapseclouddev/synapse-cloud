"use client";

import { useEffect } from "react";

import { report } from "@/lib/report";

export default function GlobalError({ error }: { error: Error }) {
  useEffect(() => {
    report(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <p>This page failed. Reload it to try again.</p>
      </body>
    </html>
  );
}
