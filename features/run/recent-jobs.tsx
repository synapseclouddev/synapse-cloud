import { ListChecks } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { StatusIcon } from "@/components/ui/status-icon";
import type { JobPage } from "@/lib/api";
import { usePoll } from "@/lib/use-poll";

const RECENT = 5;

export function RecentJobs() {
  const jobs = usePoll<JobPage>(`/v1/history?limit=${RECENT}`, 2000).data?.items ?? [];

  return (
    <Panel>
      <PanelHeader title="Recent jobs" />

      {!jobs.length && <EmptyState icon={ListChecks} title="No jobs yet" className="py-6" />}

      <ul className="divide-y divide-border-subtle">
        {jobs.map((job) => (
          <li key={job.id}>
            <Link href={`/dashboard/jobs?job=${encodeURIComponent(job.id)}`} className="flex items-center gap-3 px-card py-3 hover:bg-surface-hover">
              <StatusIcon status={job.status} />
              <span title={job.id} className="min-w-0 flex-1 truncate font-mono text-[13px]">
                {job.id}
              </span>
              <span className="shrink-0 text-[13px] tabular-nums text-secondary">
                {job.completed}/{job.total}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
