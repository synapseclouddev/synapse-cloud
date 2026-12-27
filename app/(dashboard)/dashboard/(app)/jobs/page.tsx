import { Suspense } from "react";

import { JobsView } from "@/features/jobs";

export default function Page() {
  return (
    <Suspense>
      <JobsView />
    </Suspense>
  );
}
