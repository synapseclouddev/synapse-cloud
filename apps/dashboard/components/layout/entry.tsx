import type { ReactNode } from "react";

import { Logo } from "@/components/logo";
import { Card, CardContent } from "@/components/ui/card";

export function Entry({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 font-semibold">
            <Logo /> synapse
          </div>

          {children}
        </CardContent>
      </Card>
    </div>
  );
}
