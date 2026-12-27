import { useLayoutEffect, useState } from "react";

import type { JobPage } from "@/lib/api";
import { usePoll } from "@/lib/use-poll";

const INTERVAL = 2000;

export function useJobPage(path: string) {
  const page = usePoll<JobPage>(path, INTERVAL);
  const [seen, setSeen] = useState<{ page: JobPage; skew: number } | null>(null);

  useLayoutEffect(() => {
    if (page.data) {
      setSeen({ page: page.data, skew: page.data.now - Date.now() });
    }
  }, [page.data]);

  return { page, seen };
}
