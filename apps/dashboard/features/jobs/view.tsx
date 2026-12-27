"use client";

import { ArrowUp, ListChecks } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import type { JobPage, JobSummary } from "@/lib/api";
import { useCluster } from "@/lib/cluster";
import { usePoll } from "@/lib/use-poll";

import { count } from "./format";
import { Pagination } from "./pagination";
import { JobPanel } from "./panel";
import { JobsTable } from "./table";
import { Tabs } from "./tabs";
import { Toolbar } from "./toolbar";
import { query, SIZES, useFilters } from "./use-filters";

const INTERVAL = 2000;

const TABS = [
  { id: "", label: "All jobs" },
  { id: "running", label: "Running" },
  { id: "queued", label: "Queued" },
  { id: "failed", label: "Failed" },
  { id: "done", label: "Done" },
];

const key = (job: JobSummary) => `${job.created_ms}:${job.id}`;

export function JobsView() {
  const { nodes } = useCluster();
  const { filters, update } = useFilters();
  const [cursors, setCursors] = useState<string[]>([]);
  const [anchor, setAnchor] = useState<JobSummary | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const total = useRef<number | null>(null);
  const skew = useRef(0);

  const size = SIZES.includes(Number(filters.size)) ? Number(filters.size) : 50;
  const ascending = filters.order === "asc";
  const scope = [filters.status, filters.q, filters.range, filters.from, filters.to, filters.node, filters.workflow, filters.min, filters.max, filters.order, size].join("|");
  const [paged, setPaged] = useState(scope);

  if (paged !== scope) {
    setPaged(scope);
    setCursors([]);
    setAnchor(null);
  }

  const params = query(filters);

  params.set("limit", String(size));

  if (cursors.length) {
    params.set("cursor", cursors.at(-1)!);
  }

  if (anchor && !ascending) {
    if (!cursors.length) {
      params.set("to", String(anchor.created_ms));
    }


    if (!(filters.range === "custom" && filters.to)) {
      params.set("since", key(anchor));
    }
  }

  const page = usePoll<JobPage>(`/v1/history?${params}`, INTERVAL);
  const last = useRef<JobPage | null>(null);

  if (page.data) {
    last.current = page.data;
    total.current = page.data.total;
    skew.current = page.data.now - Date.now();
  }

  const shown = page.data ?? (anchor ? last.current : null);
  const jobs = shown?.items ?? null;
  const filtered = !!(filters.status || filters.q || filters.node || filters.workflow || filters.min || filters.max) || filters.range !== "all";
  const newer = anchor ? (page.data?.newer ?? 0) : 0;

  const restart = () => {
    setCursors([]);
    setAnchor(null);
    scroller.current?.scrollTo({ top: 0 });
  };

  const next = () => {
    if (!page.data?.next_cursor) {
      return;
    }

    setAnchor(anchor ?? page.data.items[0]);
    setCursors([...cursors, page.data.next_cursor]);
    scroller.current?.scrollTo({ top: 0 });
  };

  const scrolled = () => {
    if (cursors.length) {
      return;
    }

    const top = scroller.current!.scrollTop;

    if (top > 0 && !anchor && jobs?.length) {
      setAnchor(jobs[0]);
    } else if (top === 0 && anchor && !newer) {
      setAnchor(null);
    }
  };

  const select = useCallback((job: string) => update({ job, task: "" }), [update]);
  const task = useCallback((id: number) => update({ task: String(id) }, "replace"), [update]);
  const close = useCallback(() => update({ job: "", task: "" }), [update]);

  useEffect(() => {
    if (!filters.job) {
      return;
    }

    const escape = (event: KeyboardEvent) => event.key === "Escape" && close();

    document.addEventListener("keydown", escape);

    return () => document.removeEventListener("keydown", escape);
  }, [filters.job, close]);

  return (
    <div className="relative -mx-4 -my-5 flex h-[calc(100dvh-3.5rem)] min-w-0 overflow-hidden md:-mx-6 md:-my-6 md:h-screen xl:-mx-8 xl:-my-8">
      <section aria-label="Jobs" className="flex min-w-0 flex-1 flex-col">
        <div className="px-5 pt-4">
          <div className="mb-2 flex items-center gap-3">
            <h1 className="text-[26px] leading-8 font-semibold">Jobs</h1>
            {total.current !== null && <span className="rounded-full bg-surface-hover px-2.5 py-0.5 text-sm text-secondary tabular-nums">{count(total.current)}</span>}
          </div>

          <Tabs label="Job status" value={filters.status} options={TABS} onChange={(status) => update({ status })} />
          <Toolbar filters={filters} nodes={nodes.map((node) => node.name)} update={update} />
        </div>

        {page.error && <p className="px-5 pb-2 text-[13px] text-status-bad">{page.error}. Reconnecting…</p>}

        {newer > 0 && (
          <button type="button" onClick={restart} className="mx-auto mb-2 flex items-center gap-1.5 rounded-full border border-status-run/40 bg-status-run/10 px-3 py-1 text-[13px] text-status-run">
            <ArrowUp className="size-3.5" />
            {count(newer)} new {newer === 1 ? "job" : "jobs"}
          </button>
        )}

        <div ref={scroller} onScroll={scrolled} className="min-h-0 flex-1 overflow-auto border-t border-border">
          <JobsTable
            jobs={jobs}
            skew={skew.current}
            selected={filters.job}
            compact={!!filters.job}
            ascending={ascending}
            onSelect={select}
            onSort={() => update({ order: ascending ? "" : "asc" })}
          />

          {jobs?.length === 0 &&
            (shown!.total === 0 ? (
              <EmptyState icon={ListChecks} title="No jobs yet" text="Submit one from Run or the CLI." />
            ) : (
              <EmptyState icon={ListChecks} title="No job matches" text="Change the search, the period or the filters." />
            ))}
        </div>

        <Pagination
          page={cursors.length + 1}
          size={size}
          shown={jobs?.length ?? 0}
          total={filtered ? null : total.current}
          next={!!page.data?.next_cursor}
          onFirst={restart}
          onPrevious={() => (cursors.length === 1 ? restart() : setCursors(cursors.slice(0, -1)))}
          onNext={next}
          onSize={(value) => update({ size: value === 50 ? "" : String(value) })}
        />
      </section>

      {filters.job && <JobPanel key={filters.job} id={filters.job} task={filters.task ? Number(filters.task) : null} onTask={task} onClose={close} />}
    </div>
  );
}
