"use client";

import dynamic from "next/dynamic";

export const LazyCodeEditor = dynamic(() => import("./code-editor"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-input" />,
});
