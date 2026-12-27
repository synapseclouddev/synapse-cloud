import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Shell } from "@/components/layout/shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: ReactNode }) {
  return <Shell>{children}</Shell>;
}
